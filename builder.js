"use strict";
// Конструктор маршрута: блоки-шаги, до трёх планов рядом, пересчёт денег и сроков.
// Всё состояние живёт в адресе после #: браузер не отправляет эту часть на сервер.
{
  const { $, esc, eur, data, flag, country } = window.T;
  const STEPS = [
    ["prep", "Подготовка в России", "Документы, которые проще сделать дома. Делаются параллельно."],
    ["entry", "Точка входа", "Куда уезжаете первым: страна, где можно жить без визы."],
    ["next", "Дальше: легализация", "Как остаться законно: работа по договору, учёба, ВНЖ."],
  ];
  const ENTRY = ["live", "nomad", "volunteer", "asylum"], NEXT = ["work", "study", "scholarship"];
  const LETTERS = ["А", "Б", "В"], KEYS = ["a", "b", "c"];
  const days = (n) => { const m = n % 10, h = n % 100; return `${n} ${m === 1 && h !== 11 ? "день" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "дня" : "дней"}`; };

  data().then((d) => {
    const B = d.builder || { prep: [] };
    const rate = d.meta.rubPerEUR || 100;

    // ---------- Каталог блоков ----------
    const blocks = new Map();
    for (const p of B.prep) blocks.set(p.id, { ...p, kind: "prep", eur: Math.round(p.rub / rate) });
    for (const r of d.routes) {
      const kind = ENTRY.includes(r.type) ? "entry" : NEXT.includes(r.type) ? "next" : null;
      if (!kind) continue;
      const c = country(d, r.cc) || {};
      const hidden = [
        c.groundEUR ? ["дорога", `${eur(c.groundEUR)} по земле или ${eur(c.flightEUR)} самолётом`] : c.flightEUR ? ["билет", eur(c.flightEUR)] : null,
        c.hostelEUR ? ["первая неделя в хостеле", eur(c.hostelEUR * 7)] : null,
        c.docsEUR ? ["документы: переводы, страховка, справки", eur(c.docsEUR)] : null,
        c.rentEUR && r.type !== "nomad" ? ["залог за комнату", eur(c.rentEUR)] : null,
      ].filter(Boolean);
      blocks.set(r.id, { id: r.id, kind, route: r, base: r.startEUR, cc: r.cc, title: r.title, eur: r.startEUR, hidden, what: r.deadlines, doc: c.doc, c });
    }

    // ---------- Состояние ----------
    let plans = [], haveZagran = false, land = false, demo = false, flags = [];
    const example = () => (B.examples || []).map((e) => ({ name: e.name, steps: e.steps.map((st, si) => st.filter((id) => blocks.get(id)?.kind === STEPS[si][0])) }));
    const blank = (i) => ({ name: `План ${LETTERS[i]}`, steps: [[], [], []] });
    function fromHash() {
      const q = new URLSearchParams(location.hash.slice(1));
      plans = [];
      KEYS.forEach((k, i) => {
        if (!q.has(k)) return;
        const [name, ...st] = q.get(k).split("~");
        const steps = [0, 1, 2].map((s) => (st[s] || "").split(".").filter((id) => blocks.has(id) && blocks.get(id).kind === STEPS[s][0]));
        plans.push({ name: name.slice(0, 40) || `План ${LETTERS[i]}`, steps });
      });
      haveZagran = q.get("zg") === "1";
      land = q.get("land") === "1";
      flags = (q.get("r") || "").split(".").filter((x) => (d.risks || []).some((k) => k.code === x));
      // Первый вход: показываем готовый пример одного плана, чтобы сразу были видны цифры и сроки
      demo = !plans.length && !q.has("add");
      if (!plans.length) plans = demo && example().length ? example().slice(0, 1) : [blank(0)];
      // Пришли с карточки или из подбора: #add=id.id — кладём в план А
      if (q.has("add")) {
        for (const id of q.get("add").split(".")) add(0, id);
        toHash();
      }
    }
    function toHash() {
      const q = new URLSearchParams();
      plans.forEach((p, i) => q.set(KEYS[i], [p.name, ...p.steps.map((s) => s.join("."))].join("~")));
      if (haveZagran) q.set("zg", "1");
      if (land) q.set("land", "1");
      if (flags.length) q.set("r", flags.join("."));
      history.replaceState(null, "", location.pathname + "#" + q);
    }
    function add(pi, id, before) {
      const b = blocks.get(id);
      if (!b || !plans[pi]) return;
      const s = plans[pi].steps[STEPS.findIndex((x) => x[0] === b.kind)];
      const at = s.indexOf(id);
      if (at >= 0) s.splice(at, 1);
      const pos = before ? s.indexOf(before) : -1;
      pos >= 0 ? s.splice(pos, 0, id) : s.push(id);
    }
    const remove = (pi, id) => plans[pi].steps.forEach((s) => { const i = s.indexOf(id); if (i >= 0) s.splice(i, 1); });

    // ---------- Расчёт плана ----------
    function calc(p) {
      const [prep, entry, next] = p.steps.map((s) => s.map((id) => blocks.get(id)));
      const moves = [...entry, ...next];
      // Стартовые суммы путей уже включают дорогу и первые месяцы: в одной стране берём наибольшую, а не складываем
      const byCountry = new Map();
      for (const b of moves) byCountry.set(b.cc, Math.max(byCountry.get(b.cc) || 0, b.eur));
      const moveEUR = [...byCountry.values()].reduce((a, b) => a + b, 0);
      const prepEUR = prep.reduce((a, b) => a + b.eur, 0);
      const prepRUB = prep.reduce((a, b) => a + b.rub, 0);
      const prepDays = prep.length ? Math.max(...prep.map((b) => b.days[1])) : 0;
      const prepMin = prep.length ? Math.max(...prep.map((b) => b.days[0])) : 0;
      const first = entry[0]?.c;
      const reserve = first?.flightEUR || 0;
      // Подводные камни
      const warn = [];
      const ids = new Set(p.steps.flat());
      if (moves.length && !entry.length) warn.push("Нет точки входа: куда вы поедете первым делом?");
      if (!haveZagran && !ids.has("p-zagran") && moves.some((b) => b.doc === "foreign")) warn.push(`Нужен загранпаспорт: ${[...new Set(moves.filter((b) => b.doc === "foreign").map((b) => b.c.name))].join(", ")} не пускает по внутреннему. Добавьте его в подготовку.`);
      if (!haveZagran && !ids.has("p-zagran") && moves.some((b) => b.doc === "internal")) warn.push("Въехать можно по внутреннему паспорту, но для банка, регистрации и ВНЖ всё равно нужен загранпаспорт.");
      for (const b of entry) {
        const v = b.c.visaFreeDays;
        if (v && v < 90 && !next.some((n) => n.cc === b.cc)) warn.push(`${b.c.name}: без визы только ${days(v)}, а следующего шага в этой стране в плане нет.`);
      }
      if (next.some((b) => ["study", "scholarship"].includes(b.route.type)) && !ids.has("p-apost")) warn.push("Для учёбы почти всегда нужен апостиль на аттестат или диплом, его делают за 5 рабочих дней, а с запросами — до 25.");
      if (moves.some((b) => b.route.confidence === "low")) warn.push("Часть данных — ориентир по опыту людей. Перепроверьте по источникам в карточке.");
      if (moves.some((b) => b.route.difficulty === "hard")) warn.push("В плане есть путь с большим количеством бюрократии: заложите время и запас денег.");
      // Особые риски: по странам плана и то, что важно ещё до выезда
      const special = [];
      for (const cc of new Set(moves.map((b) => b.cc))) for (const n of T.riskNotes(d, flags, cc)) special.push({ ...n, name: country(d, cc)?.name || cc });
      const before = (d.risks || []).filter((k) => flags.includes(k.code) && k.before && moves.length);
      const empty = !p.steps.flat().length;
      return { prep, entry, next, moveEUR, prepEUR, prepRUB, prepDays, prepMin, reserve, total: moveEUR + prepEUR, warn, empty, special, before };
    }
    const risk = (k) => k.special.some((x) => x.c.level === "high") ? ["высокий", "hi"] : k.warn.length + k.special.filter((x) => x.c.level === "mid").length <= 1 ? ["невысокий", "ok"] : k.warn.length <= 3 ? ["средний", "mid"] : ["высокий", "hi"];
    const when = (k) => !k.prepDays ? "сразу, документы готовы" : k.prepMin === k.prepDays ? `через ~${days(k.prepDays)}` : `через ${k.prepMin}–${days(k.prepDays)}`;

    // ---------- Отрисовка ----------
    function paletteItem(b) {
      const c = b.cc ? country(d, b.cc) : null;
      return `<li class="blk k-${b.kind}" draggable="true" data-id="${esc(b.id)}">
        <span class="blk-t">${c ? flag(b.cc) : ""}<b>${esc(b.title)}</b></span>
        <span class="blk-row"><span class="blk-m">${b.kind === "prep" ? `${b.rub ? `${b.rub.toLocaleString("ru-RU")} ₽` : "бесплатно"} · до ${days(b.days[1])}` : `от ~${eur(b.eur)}`}</span>
        <span class="blk-add">${plans.length === 1 ? `<button type="button" data-add="0">+ В план</button>` : plans.map((_, i) => `<button type="button" data-add="${i}" aria-label="Добавить «${esc(b.title)}» в ${esc(plans[i].name)}">+ ${LETTERS[i]}</button>`).join("")}</span></span>
      </li>`;
    }
    // Сколько карточка добавляет к сумме: второй путь в той же стране не платит за переезд ещё раз
    function extra(p, id) {
      const b = blocks.get(id);
      if (b.kind === "prep") return b.eur;
      const same = [...p.steps[1], ...p.steps[2]].map((x) => blocks.get(x)).filter((x) => x.cc === b.cc);
      const top = same.reduce((m, x) => (x.eur > m.eur ? x : m), same[0]);
      return top.id === b.id ? b.eur : 0;
    }
    function chip(b, pi) {
      const c = b.cc ? country(d, b.cc) : null;
      const meta = b.kind === "prep"
        ? `${b.rub ? `${b.rub.toLocaleString("ru-RU")} ₽` : "бесплатно"} · ${b.days[0] === b.days[1] ? "" : b.days[0] + "–"}${days(b.days[1])}`
        : extra(plans[pi], b.id) ? `на старт ~${eur(b.eur)}` : "+0 € — переезд уже учтён в шаге 2";
      const more = b.kind === "prep"
        ? `${esc(b.what)}${b.hidden?.length ? `<br>Неочевидное: ${b.hidden.map(esc).join("; ")}.` : ""}${b.source ? ` <a href="${esc(b.source.url)}" rel="noopener noreferrer" target="_blank">${esc(b.source.title)}</a>` : ""}`
        : `${b.hidden.length ? `В том числе: ${b.hidden.map(([t, v]) => `${esc(t)} ~${v}`).join(", ")}. ` : ""}${esc(b.what)} <a href="strana.html?c=${esc(b.cc)}">Подробнее</a>`;
      return `<li class="chip k-${b.kind}" draggable="true" data-id="${esc(b.id)}" data-plan="${pi}">
        <span class="chip-t">${c ? flag(b.cc) : ""}<b>${esc(b.title)}</b><button type="button" class="chip-x" data-del aria-label="Убрать «${esc(b.title)}» из плана">×</button></span>
        <small class="chip-m">${meta}</small>
        <details class="chip-d"><summary>что входит</summary><p>${more}</p></details>
      </li>`;
    }
    function lane(p, pi) {
      const k = calc(p), [rl, rc] = risk(k);
      return `<section class="lane" data-plan="${pi}" aria-label="${esc(p.name)}">
        <header class="lane-h"><input class="lane-n" value="${esc(p.name)}" maxlength="40" aria-label="Название плана">${plans.length > 1 ? `<button type="button" class="lane-x" data-drop-plan="${pi}" aria-label="Удалить ${esc(p.name)}">×</button>` : ""}</header>
        ${STEPS.map(([kind, title], si) => `<div class="slot" data-step="${si}">
          <p class="slot-h s${si}"><span>${si + 1}</span>${title}</p>
          <ol>${p.steps[si].map((id) => chip(blocks.get(id), pi)).join("") || `<li class="slot-e">Перетащите карточку или нажмите «+»</li>`}</ol>
        </div>`).join("")}
        <div class="lane-sum">
          ${k.empty ? `<p class="small">Добавьте блоки, и здесь появятся деньги, сроки и подводные камни.</p>` : `
          <p class="sum-big">${eur(k.total)} <small>≈ ${Math.round((k.total * rate) / 1000).toLocaleString("ru-RU")} тыс. ₽</small></p>
          <ul class="sum-l">
            ${k.prep.length ? `<li><span>Документы в России</span><b>${k.prepRUB.toLocaleString("ru-RU")} ₽</b></li>` : ""}
            ${[...p.steps[1], ...p.steps[2]].map((id) => { const x = extra(p, id); return `<li><span>${esc(blocks.get(id).title)}</span><b>${x ? eur(x) : "уже учтено"}</b></li>`; }).join("")}
            ${k.reserve ? `<li class="res"><span>Не в сумме: запас на билет обратно</span><b>${eur(k.reserve)}</b></li>` : ""}
            <li><span>Выехать можно</span><b>${when(k)}</b></li>
            <li><span>Риск</span><b class="risk ${rc}">${rl}</b></li>
          </ul>
          ${k.special.length ? `<div class="pits special"><p><b>Особые риски</b></p><ul>${k.special.map((x) => `<li><b class="risk ${T.LEVEL[x.c.level]?.[1]}">${esc(x.name)} · ${esc(x.k.short)}:</b> ${esc(x.c.text)}</li>`).join("")}</ul><p class="small"><a href="bezopasnost.html#riski">Источники и что проверить →</a> · <a href="bezopasnost.html#pomosh">Кто помогает</a></p></div>` : ""}
          ${k.warn.length ? `<div class="pits"><p><b>Подводные камни</b></p><ul>${k.warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : `<p class="small ok">Явных пробелов не видно. Всё равно перепроверьте правила по источникам.</p>`}`}
        </div>
      </section>`;
    }
    function compare() {
      const ks = plans.map(calc);
      if (ks.filter((k) => !k.empty).length < 2) return "";
      const cheapest = Math.min(...ks.filter((k) => !k.empty).map((k) => k.total));
      const fastest = Math.min(...ks.filter((k) => !k.empty).map((k) => k.prepDays));
      const row = (t, f) => `<div class="cmp-row"><span>${t}</span>${ks.map((k, i) => `<b data-c="${esc(plans[i].name)}">${k.empty ? "—" : f(k)}</b>`).join("")}</div>`;
      return `<h2>Сравнение планов</h2>
        <div class="cmp" style="--n:${plans.length}">
          <div class="cmp-row cmp-h"><span></span>${plans.map((p) => `<a>${esc(p.name)}</a>`).join("")}</div>
          ${row("Деньги на старт", (k) => `${eur(k.total)}${k.total === cheapest ? "<small>дешевле всех</small>" : ""}`)}
          ${row("Выехать можно", (k) => `${when(k)}${k.prepDays === fastest ? "<small>быстрее всех</small>" : ""}`)}
          ${row("Страна входа", (k) => k.entry[0] ? `${flag(k.entry[0].cc)}${esc(k.entry[0].c.name)}<small>${esc(k.entry[0].c.entry || "")}</small>` : "не выбрана")}
          ${row("Как остаться дольше", (k) => k.next.length ? k.next.map((b) => esc(b.title)).join("; ") : "не выбрано")}
          ${flags.length ? row("Особые риски", (k) => k.special.length ? k.special.map((x) => `${esc(x.name)}: ${esc(T.LEVEL[x.c.level]?.[0] || "")}`).join("<br>") : "нет данных по странам плана") : ""}
          ${row("Подводных камней", (k) => `${k.warn.length} · риск ${risk(k)[0]}`)}
        </div>`;
    }
    function draw() {
      const who = { ground: land, zagran: haveZagran ? "yes" : "no" };
      for (const b of blocks.values()) if (b.route) b.eur = T.byLand(d, b.route, who).startEUR;
      $("b-pal").innerHTML = STEPS.map(([kind, title], si) => {
        const list = [...blocks.values()].filter((b) => b.kind === kind);
        return `<div class="pal-g"><p class="slot-h s${si}"><span>${si + 1}</span>${title}</p>
          <ul>${list.map(paletteItem).join("") || `<li class="slot-e">${kind === "next" ? "Пока проверен только один такой путь — добавляем по мере проверки." : "Скоро."}</li>`}</ul></div>`;
      }).join("");
      $("b-lanes").style.setProperty("--n", plans.length);
      const pre = (d.risks || []).filter((k) => flags.includes(k.code) && k.before);
      $("b-before").innerHTML = pre.length ? `<p><b>До выезда</b></p><ul>${pre.map((k) => `<li><b>${esc(k.short)}:</b> ${esc(k.before)}</li>`).join("")}</ul>` : "";
      $("b-before").hidden = !pre.length;
      $("b-lanes").innerHTML = plans.map(lane).join("") + (plans.length === 1 ? `<button type="button" class="lane-ghost noprint" data-more>${plans.length === 1 ? "+ Сравнить с другим планом" : `+ План ${LETTERS[plans.length]}`}<small>Соберите вариант рядом и сравните деньги, сроки и риски</small></button>` : "");
      $("b-lanes").style.setProperty("--n", Math.max(plans.length, 2));
      $("b-add").hidden = plans.length !== 2;
      $("b-demo").hidden = !demo;
      $("b-example").style.display = demo ? "none" : "";
      $("b-reset").style.display = demo || !plans.some((p) => p.steps.flat().length) ? "none" : "";
      $("b-cmp").innerHTML = compare();
      $("b-zg").checked = haveZagran;
      $("b-land").checked = land;
      if (!$("b-risks").dataset.ready) { $("b-risks").innerHTML = T.riskChips(d, flags, "brisk"); $("b-risks").dataset.ready = "1"; }
      const sum = plans.map((p) => `${p.name}: ${eur(calc(p).total)}`).join(", ");
      $("b-tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: location.href, text: `Мой план переезда (${sum}). Проверьте, нет ли подводных камней` });
    }
    const update = () => { demo = false; toHash(); draw(); };

    // ---------- Кнопки ----------
    document.addEventListener("click", (ev) => {
      const t = ev.target;
      const a = t.closest("[data-add]");
      if (a) { add(+a.dataset.add, a.closest("[data-id]").dataset.id); update(); return; }
      if (t.closest("[data-del]")) { const c = t.closest(".chip"); remove(+c.dataset.plan, c.dataset.id); update(); return; }
      if (t.closest("[data-more]") && plans.length < 3) { 
        const p = blank(plans.length), free = LETTERS.map((l) => `План ${l}`).find((n) => !plans.some((x) => x.name === n));
        plans.push({ ...p, name: free || p.name }); update(); return; }
      const dp = t.closest("[data-drop-plan]");
      if (dp) { plans.splice(+dp.dataset.dropPlan, 1); update(); return; }
    });
    $("b-zg").addEventListener("change", () => { haveZagran = $("b-zg").checked; update(); });
    $("b-land").addEventListener("change", () => { land = $("b-land").checked; update(); });
    $("b-risks").addEventListener("change", () => { flags = [...$("b-risks").querySelectorAll("input:checked")].map((i) => i.value); update(); });
    $("b-lanes").addEventListener("change", (ev) => {
      if (!ev.target.classList.contains("lane-n")) return;
      const pi = +ev.target.closest(".lane").dataset.plan;
      plans[pi].name = ev.target.value.trim().slice(0, 40) || `План ${LETTERS[pi]}`;
      update();
    });
    $("b-example").addEventListener("click", () => { plans = example(); if (!plans.length) plans = [blank(0)]; update(); });
    $("b-reset").addEventListener("click", () => {
      plans = [blank(0)]; haveZagran = land = false; flags = [];
      $("b-risks").querySelectorAll("input").forEach((i) => { i.checked = false; });
      update();
    });
    $("b-clear").addEventListener("click", () => { plans = [blank(0)]; update(); });
    $("b-copy").addEventListener("click", () => {
      navigator.clipboard?.writeText(location.href).then(
        () => { $("b-note").textContent = "Ссылка скопирована. В ней весь план — отправьте её тем, кому доверяете."; },
        () => { $("b-note").textContent = "Скопируйте адрес из строки браузера."; });
    });

    // ---------- Перетаскивание ----------
    let dragged = null;
    document.addEventListener("dragstart", (ev) => {
      const el = ev.target.closest?.("[draggable=true][data-id]");
      if (!el) return;
      dragged = { id: el.dataset.id, from: el.dataset.plan != null ? +el.dataset.plan : null };
      ev.dataTransfer.setData("text/plain", el.dataset.id);
      ev.dataTransfer.effectAllowed = "copyMove";
      document.body.classList.add("dragging");
    });
    document.addEventListener("dragend", () => { dragged = null; document.body.classList.remove("dragging"); document.querySelectorAll(".lane.over").forEach((l) => l.classList.remove("over")); });
    $("b-lanes").addEventListener("dragover", (ev) => {
      const l = ev.target.closest(".lane");
      if (!l || !dragged) return;
      ev.preventDefault();
      document.querySelectorAll(".lane.over").forEach((x) => x !== l && x.classList.remove("over"));
      l.classList.add("over");
    });
    $("b-lanes").addEventListener("drop", (ev) => {
      const l = ev.target.closest(".lane");
      if (!l || !dragged) return;
      ev.preventDefault();
      const to = +l.dataset.plan, before = ev.target.closest(".chip")?.dataset.id;
      if (dragged.from != null && dragged.from !== to) remove(dragged.from, dragged.id);
      add(to, dragged.id, before !== dragged.id ? before : undefined);
      update();
    });

    // В PDF раскрываем «что входит», чтобы было видно, из чего складываются суммы
    addEventListener("beforeprint", () => document.querySelectorAll(".chip-d").forEach((x) => { x.open = true; }));

    fromHash();
    draw();
    addEventListener("hashchange", () => { fromHash(); draw(); });
  });
}
