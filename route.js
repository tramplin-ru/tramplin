"use strict";
// Главная: маршрут на весь экран. Шаг 1 → шаг 2 → шаг 3 → итог, выбор в один клик.
// Выбор хранится в адресе после # (ключ a, тот же формат, что в «Сравнить планы»).
{
  const { $, esc, eur, data, flag, country, evaluate } = window.T;
  const ENTRY = ["live", "nomad", "volunteer", "asylum"], NEXT = ["work", "study", "scholarship"];
  const TYPE = { asylum: "гуманитарная виза", live: "жить без визы", nomad: "жильё за помощь", volunteer: "волонтёрство", work: "работа", study: "учёба", scholarship: "стипендия" };
  const days = (n) => { const m = n % 10, h = n % 100; return `${n} ${m === 1 && h !== 11 ? "день" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "дня" : "дней"}`; };
  const mon = (n) => { const m = n % 10, h = n % 100; return `${n} ${m === 1 && h !== 11 ? "месяц" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "месяца" : "месяцев"}`; };

  data().then((d) => {
    if (!d.routes.length) return;
    const rate = d.meta.rubPerEUR || 100;
    const prepList = (d.builder?.prep || []).map((b) => ({ ...b, eur: Math.round(b.rub / rate) }));
    let sel = { prep: [], entry: null, next: null }, auto = true;

    // ---------- Адрес ----------
    const q0 = new URLSearchParams(location.hash.slice(1));
    if (q0.has("a")) {
      const [, p = "", e = "", n = ""] = q0.get("a").split("~");
      sel = { prep: p.split(".").filter((id) => prepList.some((x) => x.id === id)), entry: d.routes.some((r) => r.id === e) ? e : null, next: d.routes.some((r) => r.id === n) ? n : null };
      auto = false;
    }
    const code = () => ["Мой план", sel.prep.join("."), sel.entry || "", sel.next || ""].join("~");
    function save() {
      const q = new URLSearchParams(location.hash.slice(1));
      if (auto) q.delete("a"); else q.set("a", code());
      history.replaceState(null, "", location.pathname + "#" + q);
    }

    // ---------- Оценка путей под ответы ----------
    const P = () => T.profile ? T.profile() : { age: 19, savings: 0, save: 0, income: 0, edu: "college", langs: { ru: "C2", en: "A2" }, zagran: "yes", risks: [] };
    function rated(p, kinds) {
      return d.routes.filter((r) => kinds.includes(r.type)).map((r) => {
        const c = country(d, r.cc) || {};
        const e = evaluate(T.byLand(d, { ...r, doc: c.doc || "foreign" }, p), p);
        return { ...e, c, risk: T.riskNotes(d, p.risks || [], r.cc) };
      }).sort((a, b) => (b.ready - a.ready) || (a.fatal - b.fatal) || (a.months - b.months) || (a.r.startEUR - b.r.startEUR));
    }
    // Автовыбор: самый доступный вход, работа в той же стране, загранпаспорт, если без него не пустят
    function autopick(p, entries, nexts) {
      const e = entries.find((x) => !x.fatal);
      const n = e && nexts.find((x) => !x.fatal && x.r.cc === e.r.cc);
      sel = { entry: e?.r.id || null, next: n?.r.id || null, prep: p.zagran !== "yes" && prepList.some((x) => x.id === "p-zagran") ? ["p-zagran"] : [] };
    }

    // ---------- Итог ----------
    function summary(p, entries, nexts) {
      const E = entries.find((x) => x.r.id === sel.entry), N = nexts.find((x) => x.r.id === sel.next);
      const prep = prepList.filter((x) => sel.prep.includes(x.id));
      const moves = [E, N].filter(Boolean);
      const byC = new Map(), counted = new Set();
      for (const m of moves) if (!byC.has(m.r.cc) || m.r.startEUR > byC.get(m.r.cc).r.startEUR) byC.set(m.r.cc, m);
      for (const m of byC.values()) counted.add(m.r.id);
      const moveEUR = [...byC.values()].reduce((a, m) => a + m.r.startEUR, 0), prepRUB = prep.reduce((a, b) => a + b.rub, 0);
      const total = moveEUR + Math.round(prepRUB / rate);
      const prepDays = prep.length ? Math.max(...prep.map((x) => x.days[1])) : 0;
      const wait = Math.max(0, ...moves.filter((m) => !m.ready && isFinite(m.months)).map((m) => m.months));
      // Нехватка денег — одна строка, по самому дорогому пути; остальное (язык, возраст) — как есть
      const all = moves.flatMap((m) => m.g.filter((x) => !x.soft && !x.fatal));
      const money = all.filter((x) => x.text.startsWith("Ещё")).sort((a, b) => (b.months || 0) - (a.months || 0))[0];
      const gaps = [...(money ? [money.text] : []), ...all.filter((x) => !x.text.startsWith("Ещё")).map((x) => x.text)];
      const warn = [];
      const ids = new Set(sel.prep);
      const hasZ = p.zagran === "yes" || ids.has("p-zagran");
      if (!E) warn.push("Выберите, куда поедете первым делом — шаг 2.");
      if (!hasZ && moves.some((m) => m.c.doc === "foreign")) warn.push(`Нужен загранпаспорт: ${[...new Set(moves.filter((m) => m.c.doc === "foreign").map((m) => m.c.name))].join(", ")} не пускает по внутреннему. Отметьте его в шаге 1.`);
      if (E && E.c.visaFreeDays && E.c.visaFreeDays < 90 && !(N && N.r.cc === E.r.cc)) warn.push(`${E.c.name}: без визы только ${days(E.c.visaFreeDays)} — выберите, как остаться, в шаге 3.`);
      if (N && E && N.r.cc !== E.r.cc) warn.push(`Шаг 3 в другой стране (${N.c.name}): это второй переезд, его стоимость добавлена.`);
      if (moves.some((m) => m.r.confidence === "low")) warn.push("Часть данных — ориентир по опыту людей: перепроверьте по источникам.");
      const special = moves.flatMap((m) => m.risk.map((x) => ({ ...x, name: m.c.name }))).filter((x, i, a) => a.findIndex((y) => y.k.code === x.k.code && y.name === x.name) === i);
      const before = (d.risks || []).filter((k) => (p.risks || []).includes(k.code) && k.before);
      const high = special.some((x) => x.c.level === "high");
      const lvl = high ? ["высокий", "hi"] : !special.some((x) => x.c.level === "mid") && warn.length + special.length <= 1 ? ["невысокий", "ok"] : ["средний", "mid"];
      const reserve = E?.c.flightEUR || 0;
      const when = wait && wait * 30 >= prepDays ? `через ~${mon(wait)}` : prepDays ? `через ~${days(prepDays)}` : "хоть завтра";
      return { E, N, prep, total, prepRUB, moveEUR, counted, when, wait, gaps, warn, special, before, lvl, reserve };
    }

    // ---------- Отрисовка ----------
    function opt(kind, e, picked) {
      const r = e.r, hard = e.g.filter((x) => !x.soft && !x.fatal);
      const badge = e.fatal ? `<span class="badge no">не подходит</span>` : e.ready ? `<span class="badge ok">можно сейчас</span>` : `<span class="badge wait">${isFinite(e.months) ? "через " + mon(e.months) : "нужны накопления"}</span>`;
      const riskDot = e.risk.length ? `<span class="rdot ${e.risk.some((x) => x.c.level === "high") ? "hi" : "mid"}" title="Есть особые риски">!</span>` : "";
      return `<button type="button" class="opt k-${kind}${picked ? " sel" : ""}${e.fatal ? " dim" : ""}" data-pick="${kind}" data-id="${esc(r.id)}" aria-pressed="${picked}">
        <span class="opt-t">${flag(r.cc)}<b>${esc(r.title)}</b>${riskDot}</span>
        <span class="opt-m"><span>${esc(e.c.name || "")} · от ${eur(r.startEUR)}</span>${badge}</span>
        ${(picked || e.fatal) && !e.ready && (hard[0] || e.g.find((x) => x.fatal)) ? `<small class="opt-g">${esc((e.g.find((x) => x.fatal) || hard[0]).text)}</small>` : ""}
      </button>`;
    }
    function prepOpt(b, p) {
      const have = b.id === "p-zagran" && p.zagran === "yes";
      const on = sel.prep.includes(b.id);
      return `<button type="button" class="opt k-prep${on ? " sel" : ""}${have ? " dim" : ""}" data-pick="prep" data-id="${esc(b.id)}" aria-pressed="${on}"${have ? " disabled" : ""}>
        <span class="opt-t"><span class="chk" aria-hidden="true"></span><b>${esc(b.title)}</b></span>
        <span class="opt-m"><span>${have ? "уже есть" : `${b.rub ? b.rub.toLocaleString("ru-RU") + " ₽" : "бесплатно"} · до ${days(b.days[1])}`}</span></span>
      </button>`;
    }
    function render() {
      const p = P();
      const entries = rated(p, ENTRY), nexts = rated(p, NEXT);
      if (auto) autopick(p, entries, nexts);
      // В шаге 3 сначала пути в стране шага 2
      const cc = entries.find((x) => x.r.id === sel.entry)?.r.cc;
      nexts.sort((a, b) => ((b.r.cc === cc) - (a.r.cc === cc)));
      $("rs-1").innerHTML = prepList.map((b) => prepOpt(b, p)).join("");
      $("rs-2").innerHTML = entries.map((e) => opt("entry", e, e.r.id === sel.entry)).join("");
      $("rs-3").innerHTML = nexts.map((e) => opt("next", e, e.r.id === sel.next)).join("") + `<p class="rs-more">Учёбу и стипендии добавляем по мере проверки.</p>`;
      const s = summary(p, entries, nexts);
      $("rs-sum").innerHTML = `
        ${auto ? `<p class="rs-auto">Подобрали по вашим ответам. Нажимайте на карточки, чтобы поменять.</p>` : ""}
        <p class="rs-total">${eur(s.total)}<small>≈ ${Math.round((s.total * rate) / 1000).toLocaleString("ru-RU")} тыс. ₽ на старт</small></p>
        <ul class="sum-l">
          ${s.prep.length ? `<li><span>Документы в России</span><b>${s.prepRUB.toLocaleString("ru-RU")} ₽</b></li>` : ""}
          ${[s.E, s.N].filter(Boolean).map((m) => `<li><span>${esc(m.r.title)}</span><b>${s.counted.has(m.r.id) ? eur(m.r.startEUR) : "уже учтено"}</b></li>`).join("")}
          ${s.reserve ? `<li class="res"><span>Отдельно: запас на билет обратно</span><b>${eur(s.reserve)}</b></li>` : ""}
          <li><span>Выехать можно</span><b>${s.when}</b></li>
          <li><span>Риск</span><b class="risk ${s.lvl[1]}">${s.lvl[0]}</b></li>
        </ul>
        ${s.gaps.length ? `<div class="pits gapbox"><p><b>Чего не хватает</b></p><ul>${[...new Set(s.gaps)].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        ${s.before.length || s.special.length ? `<div class="pits special"><p><b>Особые риски</b></p><ul>${s.before.map((k) => `<li><b>${esc(k.short)}, до выезда:</b> ${esc(k.before)}</li>`).join("")}${s.special.map((x) => `<li><b class="risk ${T.LEVEL[x.c.level]?.[1]}">${esc(x.name)} · ${esc(x.k.short)}:</b> ${esc(x.c.text)}</li>`).join("")}</ul><p class="small"><a href="bezopasnost.html#riski">Источники</a> · <a href="bezopasnost.html#pomosh">Кто помогает</a></p></div>` : ""}
        ${(() => { const orgs = (d.orgs || []).filter((o) => o.for.some((f) => (p.risks || []).includes(f))); return orgs.length ? `<div class="help-box"><p><b>Кто поможет бесплатно</b></p><ul>${orgs.map((o) => `<li>${o.url ? `<a href="${esc(o.url)}" rel="noopener noreferrer" target="_blank">${esc(o.name)}${o.agent ? "*" : ""}</a>` : `<a href="bezopasnost.html#pomosh">${esc(o.name)}</a>`} — ${esc(o.what.split(":")[0].split(".")[0])}</li>`).join("")}</ul><p class="small">${orgs.some((o) => o.agent) ? "* иноагент в РФ. " : ""}<a href="bezopasnost.html#pomosh">Подробнее и статусы →</a></p></div>` : ""; })()}
        ${s.warn.length ? `<div class="pits"><p><b>Подводные камни</b></p><ul>${s.warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
        ${(p.risks || []).length ? "" : `<p class="small rs-hint">Военнообязанный, есть дела или вы ЛГБТ+? <button type="button" class="linklike" data-more-open>Отметьте это</button> — покажем риски по странам и кто поможет.</p>`}
        <div class="rs-act">
          <button type="button" class="btn2 hot" id="rs-copy">Поделиться планом</button>
          <p class="rs-links"><a id="rs-tg" target="_blank" rel="noopener noreferrer">Telegram</a> · <button type="button" class="linklike" onclick="print()">PDF</button> · <a id="rs-cmp" href="#">сравнить с другим планом</a></p>
        </div>
        <p class="small" id="rs-note">План хранится только в ссылке.</p>`;
      $("rs-bar").innerHTML = `<b>${eur(s.total)}</b> · выехать ${s.when} · риск <b class="risk ${s.lvl[1]}">${s.lvl[0]}</b> <a href="#rs-sum">Итог ↓</a>`;
      const extra = new URLSearchParams();
      extra.set("a", code());
      extra.set("b", "План Б~~~");
      if (p.zagran === "yes") extra.set("zg", "1");
      if (p.ground) extra.set("land", "1");
      if (p.risks?.length) extra.set("r", p.risks.join("."));
      $("rs-cmp").href = "marshrut.html#" + extra;
      $("rs-tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: location.href, text: `Мой план переезда: ${eur(s.total)}, выехать ${s.when}. Проверьте, нет ли подводных камней` });
    }

    document.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-pick]");
      if (b) {
        const { pick, id } = b.dataset;
        auto = false;
        if (pick === "prep") sel.prep = sel.prep.includes(id) ? sel.prep.filter((x) => x !== id) : [...sel.prep, id];
        else sel[pick] = sel[pick] === id ? null : id;
        save(); render();
        return;
      }
      if (ev.target.id === "rs-copy") {
        save();
        const q = new URLSearchParams(location.hash.slice(1)); q.set("a", code());
        const url = location.origin + location.pathname + "#" + q;
        if (navigator.share && matchMedia("(pointer: coarse)").matches) { navigator.share({ title: "Мой план переезда", url }).catch(() => {}); return; }
        navigator.clipboard?.writeText(url).then(() => { $("rs-note").textContent = "Ссылка скопирована. В ней весь план и ваши ответы."; }, () => { $("rs-note").textContent = "Скопируйте адрес из строки браузера."; });
      }
    });
    // Ответы анкеты меняют оценки; app.js переписывает адрес, поэтому сохраняем выбор после него
    $("form").addEventListener("reset", () => { auto = true; });
    const again = () => setTimeout(() => { save(); render(); }, 0);
    $("form").addEventListener("input", again);
    $("form").addEventListener("change", again);
    document.querySelector(".quick-sum")?.addEventListener("click", again);
    const fit = () => document.documentElement.style.setProperty("--top", $("bar").offsetHeight + "px");
    addEventListener("resize", fit); fit();
    setTimeout(render, 0); // после app.js: флажки рисков из ссылки уже на месте
  });
}
