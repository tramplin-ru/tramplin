"use strict";
// «Сравнить планы»: одна таблица на два плана. Страна и пути выбираются в её ячейках, список открывается поверх страницы.
// Высота таблицы не зависит от того, сколько в базе стран, путей и рисков.
// Всё состояние живёт в адресе после #: браузер не отправляет эту часть на сервер.
{
  const { $, esc, eur, data, flag, country } = window.T;
  const ENTRY = ["live", "nomad", "volunteer", "asylum"], NEXT = ["work", "study", "scholarship"], STUDY = ["study", "scholarship"];
  const LETTERS = ["А", "Б"], KEYS = ["a", "b"];
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
  const days = (n) => `${n} ${plural(n, "день", "дня", "дней")}`;

  data().then((d) => {
    // direct — на учёбу едут сразу, без «пожить в стране»: такой путь и въезд, и способ остаться
    const entries = d.routes.filter((r) => ENTRY.includes(r.type) || r.direct), nexts = d.routes.filter((r) => NEXT.includes(r.type));
    if (!entries.length) { $("b-cmp").innerHTML = T.REBUILD; return; }
    const rate = d.meta.rubPerEUR || 100;
    const route = (id) => d.routes.find((r) => r.id === id);
    const cheapest = (list) => [...list].sort((a, b) => a.startEUR - b.startEUR)[0];
    // Обычный въезд в страну; если его нет — сразу учёба
    const way = (cc) => { const own = entries.filter((r) => r.cc === cc), simple = own.filter((r) => !r.direct); return cheapest(simple.length ? simple : own); };
    const lands = [...new Set(entries.map((r) => r.cc))];

    // ---------- Состояние ----------
    let plans = [], zg = false, land = false, flags = [], sav = null, ready = [], age = null;
    // Второй план по умолчанию — самый доступный вход в другую страну: сравнение видно сразу
    const other = (cc) => ({ entry: cheapest(entries.filter((r) => r.cc !== cc && r.type !== "asylum" && !r.direct))?.id || entries[0].id, next: null });
    function fromHash() {
      const q = new URLSearchParams(location.hash.slice(1));
      zg = q.get("zg") === "1"; land = q.get("land") === "1";
      flags = (q.get("r") || "").split(".").filter((x) => (d.risks || []).some((k) => k.code === x));
      ready = (q.get("dn") || "").split(".").filter((x) => d.builder.prep.some((b) => b.id === x));
      sav = q.has("sav") && isFinite(+q.get("sav")) ? Math.max(0, +q.get("sav")) : null;
      age = parseInt(q.get("age"), 10) || null; // нужен только для обратной ссылки на главную
      const make = (e, n) => {
        const pick = (list, ids) => ids.map((id) => list.find((r) => r.id === id)).find(Boolean), E = pick(entries, e), N = pick(nexts, n);
        if (!E && !N) return null;
        if (!E && N.direct || E && N && E.id === N.id) return { entry: N.id, next: null };
        return { entry: (E || way(N.cc) || entries[0]).id, next: N?.id || null };
      };
      // В старых ссылках шагов могло быть несколько: берём первый подходящий
      plans = KEYS.filter((k) => q.has(k)).map((k) => { const [, , e = "", n = ""] = q.get(k).split("~"); return make(e.split("."), n.split(".")); }).filter(Boolean);
      if (q.has("add")) { const ids = q.get("add").split("."), p = make(ids, ids); if (p) plans = [p]; }
      if (!plans.length) plans = [{ entry: cheapest(entries.filter((r) => !r.direct)).id, next: null }];
      if (plans.length < 2) plans.push(other(route(plans[0].entry).cc));
    }
    function toHash() {
      const q = new URLSearchParams();
      plans.forEach((p, i) => q.set(KEYS[i], [`План ${LETTERS[i]}`, "", p.entry, p.next || ""].join("~")));
      if (zg) q.set("zg", "1");
      if (land) q.set("land", "1");
      if (flags.length) q.set("r", flags.join("."));
      if (ready.length) q.set("dn", ready.join("."));
      if (sav != null) q.set("sav", sav);
      if (age) q.set("age", age);
      history.replaceState(null, "", location.pathname + "#" + q);
    }

    // ---------- Расчёт: те же правила, что у плана на главной ----------
    const priced = (r) => r && { r: T.byLand(d, r, { ground: land, zagran: zg ? "yes" : "no" }), c: country(d, r.cc) || {} };
    function calc(p) {
      const E = priced(route(p.entry)), N = priced(route(p.next)), moves = [E, N].filter(Boolean);
      // Стартовая сумма уже включает дорогу: в одной стране берём наибольшую, а не складываем
      const byC = new Map();
      for (const m of moves) byC.set(m.r.cc, Math.max(byC.get(m.r.cc) || 0, m.r.startEUR));
      const total = [...byC.values()].reduce((a, b) => a + b, 0);
      const foreign = moves.some((m) => m.c.doc === "foreign");
      const docs = d.builder.prep.filter((b) => !ready.includes(b.id) && ((b.id === "p-zagran" && !zg) || (b.id === "p-apost" && moves.some((m) => STUDY.includes(m.r.type)))));
      const special = [...new Set(moves.map((m) => m.r.cc))].flatMap((cc) => T.riskNotes(d, flags, cc).map((n) => ({ ...n, name: country(d, cc)?.name || cc })));
      const { warn, lvl } = T.planRisk(zg || ready.includes("p-zagran") ? "yes" : "no", E, N, special);
      // Без загранпаспорта в эти страны не впустят; остальные документы выезд не держат
      const pass = foreign && docs.find((b) => b.id === "p-zagran");
      const S = N || (E.r.direct ? E : null);
      const window_ = S && S.r.window && !/круглый год|в любой/i.test(S.r.window) ? S.r.window : "";
      // На учёбу едут к началу приёма или семестра, а не «хоть сейчас»
      const till = E.r.direct ? Math.min(...E.r.intake.map((m) => (m - new Date().getMonth() + 11) % 12)) : 0;
      return { E, N, total, docs, docsRUB: docs.reduce((a, b) => a + b.rub, 0), special, warn, lvl, wait: Math.max(till * 30, pass ? pass.days[1] : 0),
        when: till > 2 ? `через ~${till} мес.` : pass ? `через ${pass.days[0]}–${days(pass.days[1])}` : "хоть сейчас", window: window_ };
    }

    // ---------- Отрисовка ----------
    const name = (cc) => country(d, cc)?.name || cc;
    let more = false; // раскрыто ли «Почему такой риск»
    // Тот же план на главной: с чек-листом, документами и источниками
    function open(p, k) {
      const q = new URLSearchParams({ a: ["Мой план", "", ...(route(p.entry).direct && !p.next ? ["", p.entry] : [p.entry, p.next || ""])].join("~"), m: p.next || p.entry, zagran: zg ? "yes" : "no" });
      if (sav != null) q.set("savings", sav);
      if (age) q.set("age", age);
      if (land) q.set("ground", "1");
      if (flags.length) q.set("r", flags.join("."));
      if (ready.length) q.set("done", ready.map((x) => "doc." + x).join(","));
      return "podbor.html#" + q;
    }
    const cell = (i, kind, html) => `<button type="button" class="b3-p" data-plan="${i}" data-kind="${kind}" aria-haspopup="true" aria-expanded="false"><span>${html}</span><i aria-hidden="true"></i></button>`;
    function table(ks) {
      const best = (f) => { const [x, y] = ks.map(f); return x === y ? null : Math.min(x, y); };
      const cheap = best((k) => k.total), fast = best((k) => k.wait), live = best((k) => k.E.r.monthlyEUR || Infinity);
      const win = (on, t) => (on ? ` <em>${t}</em>` : "");
      const row = (t, f, cls = "") => `<div class="b3-r ${cls}" role="row"><span role="rowheader">${t}</span>${ks.map((k, i) => `<div role="cell">${f(k, i)}</div>`).join("")}</div>`;
      const pre = (d.risks || []).filter((k) => flags.includes(k.code) && k.before);
      return `<div role="table" aria-label="Сравнение двух планов">
        <div class="b3-r b3-h" role="row"><span role="columnheader"></span>${ks.map((_, i) => `<div role="columnheader"><b>${LETTERS[i]}</b>План ${LETTERS[i]}</div>`).join("")}</div>
        ${row("Страна", (k, i) => cell(i, "land", `${flag(k.E.r.cc)}${esc(name(k.E.r.cc))}`), "b3-c")}
        ${row("Как уехать", (k, i) => cell(i, "entry", esc(k.E.r.short || k.E.r.title)), "b3-c")}
        ${row("Как остаться", (k, i) => cell(i, "next", k.N ? `${k.N.r.cc === k.E.r.cc ? "" : flag(k.N.r.cc)}${esc(k.N.r.short || k.N.r.title)}` : k.E.r.direct ? "По этой учёбе" : "Решу на месте"), "b3-c b3-last")}
        ${row("На старт", (k) => `<strong>${eur(k.total)}</strong>${win(k.total === cheap, "дешевле")}<small>≈ ${Math.round((k.total * rate) / 1000).toLocaleString("ru-RU")} тыс. ₽${sav == null ? "" : k.total > sav ? ` · нужно ещё ${eur(k.total - sav)}` : ` · <span class="enough">денег хватает</span>`}</small>`)}
        ${row("Документы", (k) => k.docs.length ? `${k.docsRUB.toLocaleString("ru-RU")} ₽<small>${k.docs.map((b) => b.id === "p-zagran" ? "загранпаспорт" : b.id === "p-apost" ? "апостиль" : esc(b.title)).join(", ")}</small>` : "не нужны")}
        ${row("Выехать можно", (k) => `${k.when}${win(k.wait === fast, "быстрее")}${k.window ? `<small>приём ${esc(k.window)}</small>` : ""}`)}
        ${row("Без визы", (k) => { const v = k.E.c.visaFreeDays; return k.E.c.visaFreeText ? esc(k.E.c.visaFreeText) : v >= 365 ? "год" : v ? days(v) : "нужна виза"; })}
        ${row("Жизнь в месяц", (k) => k.E.r.monthlyEUR ? `~${eur(k.E.r.monthlyEUR)}${win(k.E.r.monthlyEUR === live, "дешевле")}` : "—")}
        ${row("Риск", (k) => `<span class="risk ${k.lvl[1]}">${k.lvl[0]}</span>${k.special.length ? `<small>${k.special.map((x) => `${esc(x.k.short)}: ${esc(T.LEVEL[x.c.level]?.[0] || "")}`).join("; ")}</small>` : ""}`)}
        <button type="button" class="b3-more" id="b-why" aria-expanded="${more}">${more ? "Скрыть подробности" : "Почему такой риск и на что обратить внимание"}</button>
        ${more ? `${row("Подводные камни", (k) => k.warn.length ? `<ul>${k.warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : "явных пробелов не видно", "b3-d")}
        ${flags.length ? row("Особые риски", (k) => k.special.length ? `<ul>${k.special.map((x) => `<li><b>${esc(x.name)} · ${esc(x.k.short)}.</b> ${esc(x.c.text)}</li>`).join("")}</ul>` : "нет данных по странам плана", "b3-d") : ""}
        ${pre.length ? `<div class="b3-pre"><b>До выезда, для любого плана</b><ul>${pre.map((k) => `<li><b>${esc(k.short)}:</b> ${esc(k.before)}</li>`).join("")}</ul></div>` : ""}
        ${flags.length ? `<p class="small"><a href="bezopasnost.html#riski">Источники и что проверить →</a> · <a href="bezopasnost.html#pomosh">Кто помогает</a></p>` : ""}` : ""}
        ${row("", (k, i) => `<a class="btn2" href="${esc(open(plans[i], k))}">Открыть по шагам</a>`, "b3-go noprint")}
      </div>`;
    }
    // Вывод одной фразой: что дешевле и что быстрее
    function verdict([x, y]) {
      const c = x.total - y.total, w = x.wait - y.wait;
      if (plans[0].entry === plans[1].entry && plans[0].next === plans[1].next) return "Планы одинаковые: поменяйте что-нибудь в одном из них";
      if (!c) return w ? `Цена одинаковая, план ${LETTERS[w < 0 ? 0 : 1]} быстрее` : "По деньгам и срокам планы одинаковые";
      const ch = c < 0 ? 0 : 1, t = `План ${LETTERS[ch]} дешевле на ${eur(Math.abs(c))}`;
      return !w ? t : (w < 0 ? 0 : 1) === ch ? `${t} и быстрее` : `${t}, зато план ${LETTERS[1 - ch]} быстрее`;
    }
    function draw() {
      const ks = plans.map(calc);
      $("b-verdict").textContent = verdict(ks);
      $("b-cmp").innerHTML = table(ks);
      $("b-cond").textContent = [zg ? "загранпаспорт есть" : "без загранпаспорта", sav == null ? "" : `накоплено ${eur(sav)}`, land ? "по земле" : "", flags.length ? `отмечено рисков: ${flags.length}` : "риски не отмечены"].filter(Boolean).join(" · ");
      $("b-zg").checked = zg; $("b-land").checked = land;
      if (document.activeElement !== $("b-sav")) $("b-sav").value = sav ?? "";
      $("b-risks").querySelectorAll("input").forEach((i) => { i.checked = flags.includes(i.value); });
      $("b-tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: location.href, text: `Сравниваю переезд: ${ks.map((k, i) => `план ${LETTERS[i]} — ${name(k.E.r.cc)}, ${eur(k.total)}`).join("; ")}. Проверьте, нет ли подводных камней` });
    }
    const update = () => { toHash(); draw(); };

    // ---------- Список вариантов поверх страницы ----------
    const pop = document.createElement("div");
    pop.className = "b3-pop"; pop.hidden = true;
    let from = null; // ячейка, из которой открыли
    const opt = (id, on, title, sub, find = "") => `<button type="button" class="pk" data-id="${esc(id)}" data-find="${esc(find.toLowerCase())}" aria-pressed="${on}"><i aria-hidden="true"></i><span><b>${title}</b><small>${sub}</small></span></button>`;
    function options(p, kind) {
      const cc = route(p.entry).cc, price = (r) => `от ${eur(priced(r).r.startEUR)}`;
      if (kind === "land") return (lands.length > 8 ? `<input type="search" class="b3-q" placeholder="Найти страну" aria-label="Найти страну">` : "")
        + lands.map((x) => { const v = country(d, x)?.visaFreeDays, vt = country(d, x)?.visaFreeText; return opt(x, x === cc, `${flag(x)}${esc(name(x))}`, `${price(way(x))} · ${vt ? `без визы, ${esc(vt)}` : v >= 365 ? "год без визы" : v ? `${days(v)} без визы` : "нужна виза"}`, name(x)); }).join("");
      if (kind === "entry") return entries.filter((r) => r.cc === cc).map((r) => opt(r.id, r.id === p.entry, esc(r.title), price(r))).join("");
      const own = nexts.filter((r) => r.cc === cc && r.id !== p.entry && !route(p.entry).direct), far = nexts.filter((r) => r.cc !== cc), line = (r) => opt(r.id, r.id === p.next, `${r.cc === cc ? "" : flag(r.cc)}${esc(r.title)}`, price(r));
      return opt("", !p.next, route(p.entry).direct ? "По этой учёбе" : "Решу на месте", route(p.entry).direct ? "документы на проживание дают как студенту" : route(p.entry).type === "asylum" ? "остаться помогает ходатайство об убежище" : "сумма не меняется")
        + (own.length ? own.map(line).join("") : route(p.entry).direct ? "" : `<p>В этой стране проверенных путей пока нет.</p>`)
        + (far.length ? `<p>Поехать дальше: второй переезд, его цена прибавится</p>${far.map(line).join("")}` : "");
    }
    function close(focus) {
      if (pop.hidden) return;
      pop.hidden = true;
      const c = from; from = null;
      const now = c && $("b-cmp").querySelector(`[data-plan="${c.plan}"][data-kind="${c.kind}"]`);
      now?.setAttribute("aria-expanded", "false");
      if (focus) now?.focus({ preventScroll: true });
    }
    function show(b) {
      close();
      from = { plan: +b.dataset.plan, kind: b.dataset.kind };
      pop.innerHTML = options(plans[from.plan], from.kind);
      const box = $("b-cmp"); box.append(pop);
      const o = box.getBoundingClientRect(), r = b.getBoundingClientRect(), w = Math.min(o.width, Math.max(r.width, 340));
      pop.style.width = `${w}px`;
      pop.style.left = `${Math.min(r.left - o.left, o.width - w)}px`;
      pop.style.top = `${r.bottom - o.top + 6}px`;
      pop.hidden = false;
      b.setAttribute("aria-expanded", "true");
      (pop.querySelector("[aria-pressed=true]") || pop.querySelector("button")).focus({ preventScroll: true });
      pop.scrollTop = 0;
      // Внизу экрана списку может не хватить места: чуть подвигаем страницу
      const over = pop.getBoundingClientRect().bottom + 12 - innerHeight;
      if (over > 0) scrollBy({ top: Math.min(over, r.top - 90) });
    }

    // ---------- Действия ----------
    $("b-cmp").addEventListener("click", (ev) => {
      const c = ev.target.closest(".b3-p");
      if (c) { const same = from && from.plan === +c.dataset.plan && from.kind === c.dataset.kind; same ? close(true) : show(c); return; }
      if (ev.target.closest("#b-why")) { more = !more; draw(); $("b-why").focus({ preventScroll: true }); return; }
      const b = ev.target.closest(".b3-pop [data-id]");
      if (!b) return;
      const p = plans[from.plan], { kind } = from, { id } = b.dataset;
      if (kind === "land") { if (route(p.entry).cc !== id) { p.entry = way(id).id; p.next = null; } }
      else if (kind === "entry") { p.entry = id; if (p.next === id || route(id).direct && route(p.next)?.cc === route(id).cc) p.next = null; }
      else p.next = id || null;
      update();
      close(true);
    });
    pop.addEventListener("input", (ev) => { const v = ev.target.value.trim().toLowerCase(); pop.querySelectorAll("[data-find]").forEach((x) => { x.hidden = !x.dataset.find.includes(v); }); });
    document.addEventListener("pointerdown", (ev) => { if (!pop.hidden && !ev.target.closest(".b3-pop, .b3-p")) close(); });
    pop.addEventListener("focusout", (ev) => { if (ev.relatedTarget && !pop.contains(ev.relatedTarget) && !ev.relatedTarget.closest(".b3-p")) close(); });
    addEventListener("resize", () => close());
    addEventListener("beforeprint", () => { if (!more) { more = true; draw(); } });
    $("b-zg").addEventListener("change", () => { zg = $("b-zg").checked; update(); });
    $("b-land").addEventListener("change", () => { land = $("b-land").checked; update(); });
    $("b-sav").addEventListener("input", () => { const v = $("b-sav").value; sav = v === "" ? null : Math.max(0, +v || 0); update(); });
    $("b-risks").innerHTML = T.riskChips(d, flags, "brisk");
    $("b-risks").addEventListener("change", () => { flags = [...$("b-risks").querySelectorAll("input:checked")].map((i) => i.value); update(); });
    $("b-copy").addEventListener("click", () => {
      navigator.clipboard?.writeText(location.href).then(
        () => { $("b-note").textContent = "Ссылка скопирована. В ней оба плана — отправьте её тем, кому доверяете."; },
        () => { $("b-note").textContent = "Скопируйте адрес из строки браузера."; });
    });

    fromHash(); toHash(); draw();
    addEventListener("hashchange", () => { close(); fromHash(); draw(); });
  });
}
