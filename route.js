"use strict";
// Главная: один инструмент. Слева пути по срокам, справа план выбранного пути: Россия → дорога → как остаться → деньги и риски.
// Выбор хранится в адресе после #: a — шаги плана (тот же формат, что в «Сравнить планы»), m — выбранная карточка.
{
  const { $, esc, eur, data, flag, country, evaluate } = window.T;
  const ENTRY = ["live", "nomad", "volunteer", "asylum"], NEXT = ["work", "study", "scholarship"];
  const FAST = ["live", "nomad", "work"]; // срочный режим: без приёмных кампаний и долгих оформлений
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
  const days = (n) => `${n} ${plural(n, "день", "дня", "дней")}`;
  const mon = (n) => `${n} ${plural(n, "месяц", "месяца", "месяцев")}`;
  // Сроки без дыр: каждый подходящий путь попадает ровно в одну вкладку
  const TABS = [
    ["now", "Можно сейчас", (e) => e.ready],
    ["half", "Через 1–6 месяцев", (e) => !e.ready && e.months <= 6],
    ["year", "Через 7–12 месяцев", (e) => !e.ready && e.months > 6 && e.months <= 12],
    ["far", "Позже", (e) => !e.ready && e.months > 12],
  ];
  const narrow = matchMedia("(max-width: 767px)"); // план выезжает шторкой снизу

  data().then((d) => {
    if (!d.routes.length) { $("rs-list").innerHTML = T.REBUILD; return; }
    const rate = d.meta.rubPerEUR || 100;
    const prepList = (d.builder?.prep || []).map((b) => ({ ...b, eur: Math.round(b.rub / rate) }));
    const has = (id) => d.routes.some((r) => r.id === id);
    const plan = $("rs-plan");
    let sel = { entry: null, next: null }, main = null, auto = true;
    let tab = null;          // вкладка, которую выбрали руками
    let allRoutes = false;   // на телефоне сначала 4 пути, остальные по кнопке
    let open = false;        // на телефоне план открыт шторкой

    // ---------- Адрес ----------
    const q0 = new URLSearchParams(location.hash.slice(1));
    if (q0.has("a")) {
      const [, , e = "", n = ""] = q0.get("a").split("~");
      sel = { entry: has(e) ? e : null, next: has(n) ? n : null };
      main = [q0.get("m"), sel.next, sel.entry].find((id) => id && (id === sel.entry || id === sel.next)) || null;
      auto = !main;
    }
    const code = () => ["Мой план", docsLeft(T.profile()).map((b) => b.id).join("."), sel.entry || "", sel.next || ""].join("~");
    function save() {
      const q = new URLSearchParams(location.hash.slice(1));
      if (auto) { q.delete("a"); q.delete("m"); } else { q.set("a", code()); q.set("m", main); }
      history.replaceState(null, "", location.pathname + "#" + q);
    }

    // ---------- Оценка путей под ответы ----------
    function rate_(p) {
      return d.routes.map((r) => {
        const c = country(d, r.cc) || {};
        const e = evaluate(T.byLand(d, { ...r, doc: c.doc || "foreign" }, p), p);
        // Учёба начинается по приёму: даже с деньгами на руках раньше него не уехать
        const till = Math.min(...(r.intake || []).map((m) => (m - new Date().getMonth() + 11) % 12));
        if (isFinite(till) && till > 0) { e.ready = false; e.months = Math.max(e.months, till); }
        return { ...e, c, risk: T.riskNotes(d, p.risks || [], r.cc) };
      }).sort((a, b) => (b.ready - a.ready) || (a.fatal - b.fatal) || (a.months - b.months) || (a.r.startEUR - b.r.startEUR));
    }
    const fits = (e, p) => !e.fatal && p.types.includes(e.r.type)
      && (!p.onlyEnRu || e.r.languages.every((l) => l.lang === "en" || l.lang === "ru"))
      && (!p.urgent || FAST.includes(e.r.type));

    // Подставляем шаги под выбранную карточку: вход в ту же страну и нужные документы
    function choose(id, all) {
      const e = all.find((x) => x.r.id === id);
      main = id;
      if (ENTRY.includes(e.r.type)) sel = { ...sel, entry: id, next: null };
      else {
        // Берём самый доступный вход, чтобы сумма плана совпала с карточкой; другой можно выбрать в шаге 2
        const way = e.r.direct ? null : all.filter((x) => ENTRY.includes(x.r.type) && x.r.cc === e.r.cc && !x.fatal).sort((a, b) => a.r.startEUR - b.r.startEUR)[0];
        sel = { ...sel, next: id, entry: way?.r.id || null };
      }
    }
    // Документы: что нужно именно для этого плана и что уже готово. Отметки «готово» живут в адресе, как и шаги
    function need(p) {
      const moves = last.filter((x) => x.r.id === sel.entry || x.r.id === sel.next);
      const done = (new URLSearchParams(location.hash.slice(1)).get("done") || "").split(",");
      return prepList.map((b) => {
        const why = b.id === "p-zagran" && p.zagran === "no" ? (moves.some((m) => m.c.doc === "foreign") ? "без него не впустят" : "для банка и регистрации")
          : b.id === "p-apost" && moves.some((m) => ["study", "scholarship"].includes(m.r.type)) ? "для учёбы" : "";
        return { ...b, why, have: b.id === "p-zagran" && p.zagran !== "no", done: done.includes("doc." + b.id) };
      }).filter((b) => (b.done = b.done || b.have, true)).map((b) => ({ ...b, needed: !!b.why }));
    }
    const docsLeft = (p) => need(p).filter((b) => b.needed && !b.done);

    // ---------- Итог ----------
    function summary(p, all) {
      const E = all.find((x) => x.r.id === sel.entry), N = all.find((x) => x.r.id === sel.next);
      const moves = [E, N].filter(Boolean);
      // Стартовая сумма пути уже включает дорогу: в одной стране берём наибольшую, а не складываем
      const byC = new Map();
      for (const m of moves) if (!byC.has(m.r.cc) || m.r.startEUR > byC.get(m.r.cc).r.startEUR) byC.set(m.r.cc, m);
      const counted = new Set([...byC.values()].map((m) => m.r.id));
      const total = [...byC.values()].reduce((a, m) => a + m.r.startEUR, 0);
      const docsRUB = docsLeft(p).reduce((a, b) => a + b.rub, 0);
      const never = moves.some((m) => !m.fatal && !isFinite(m.months));
      const wait = Math.max(0, ...moves.filter((m) => !m.ready && isFinite(m.months)).map((m) => m.months));
      // Нехватка денег — одна строка, по самому дорогому пути; остальное (язык, возраст) — как есть
      const lack = moves.flatMap((m) => m.g.filter((x) => !x.soft));
      const money = lack.filter((x) => x.text.startsWith("Ещё")).sort((a, b) => (b.months || 0) - (a.months || 0))[0];
      const saved = $("save").value !== $("save").defaultValue; // срок называем, только если человек сам сказал, сколько откладывает
      const short = total - p.savings;
      const gaps = [...new Set([...(money && short > 0 ? [`Нужно ещё ${eur(short)} до минимального бюджета${saved && isFinite(money.months) ? `: примерно ${mon(money.months)}, если откладывать ${eur(p.save)}` : ""}`] : []), ...lack.filter((x) => !x.text.startsWith("Ещё")).map((x) => x.text)])];
      const special = moves.flatMap((m) => m.risk.map((x) => ({ ...x, name: m.c.name }))).filter((x, i, a) => a.findIndex((y) => y.k.code === x.k.code && y.name === x.name) === i);
      const before = (d.risks || []).filter((k) => (p.risks || []).includes(k.code) && k.before);
      const { warn, lvl } = T.planRisk(p.zagran, E, N, special);
      const when = never ? "когда появятся накопления" : wait ? `через ~${mon(wait)}` : "хоть сейчас";
      const term = never ? "нужны накопления" : wait ? `~${mon(wait)}` : "можно ехать";
      const pace = wait && money && isFinite(money.months) && money.months === wait && p.save > 0 ? `если откладывать ${eur(p.save)} в месяц` : "";
      return { E, N, total, docsRUB, counted, when, term, pace, gaps, warn, special, before, lvl, reserve: E?.c.flightEUR || N?.c.flightEUR || 0 };
    }

    // Приём не круглый год: показываем его в плане и коротко в карточке
    const intake = (r) => NEXT.includes(r.type) && r.window && !/круглый год|в любой/i.test(r.window) ? r.window : "";

    // ---------- Список путей ----------
    function routeCard(e, p) {
      const r = e.r, on = r.id === main, gap = r.startEUR - p.savings, hi = e.risk.some((x) => x.c.level === "high");
      // Денег хватает, но мешает другое: говорим что, иначе зелёное «хватает» обманет
      const other = p.age < r.age[0] ? `с ${r.age[0]} лет` : p.zagran === "no" && e.c.doc === "foreign" ? "нужен загранпаспорт" : intake(r) ? "приём по срокам" : "";
      return `<button type="button" class="rt${on ? " on" : ""}" data-main="${esc(r.id)}" ${narrow.matches ? `aria-haspopup="dialog"` : `aria-pressed="${on}"`}>
        <span class="rt-c">${flag(r.cc)}${esc(e.c.name || "")}${e.risk.length ? `<span class="rt-r ${hi ? "hi" : "mid"}">${hi ? "высокий риск" : "есть риски"}</span>` : ""}</span>
        <b>${esc(r.title)}</b>
        <span class="rt-m"><span>от ${eur(r.startEUR)}${r.byLand ? " по земле" : ""}</span><span class="${gap > 0 ? "lack" : "enough"}">${gap > 0 ? `не хватает ${eur(gap)}` : "хватает"}</span>${other ? `<span class="lack">${other}</span>` : ""}</span>
      </button>`;
    }

    // Одна строка на страну; варианты раскрываются внутри выбранной
    const REG = [["near", "Поближе"], ["eu", "Европа"], ["asia", "Азия"], ["latam", "Латинская Америка"]];
    const regOf = (e) => e.c.region || "near";
    let region = "";
    function countryRow(es, p) {
      const e = es[0], r = e.r, on = es.some((x) => x.r.id === main);
      if (on && es.length > 1) return `<div class="rc-g"><p class="rc-h">${flag(r.cc)}<b>${esc(e.c.name)}</b><small>${T.army(d, r.cc)?.level === "high" ? `<i class="rt-r hi">призывнику не ехать</i> · ` : ""}${es.length} ${plural(es.length, "путь", "пути", "путей")}</small></p>${es.map((x) => routeCard(x, p)).join("")}</div>`;
      const gap = r.startEUR - p.savings, hi = e.risk.some((x) => x.c.level === "high");
      return `<button type="button" class="rt rc${on ? " on" : ""}" data-main="${esc(r.id)}" ${narrow.matches ? `aria-haspopup="dialog"` : `aria-pressed="${on}"`}>${flag(r.cc)}<span class="rc-n"><b>${esc(e.c.name)}</b><small>${e.risk.length ? `<i class="rt-r ${hi ? "hi" : "mid"}">${hi ? "высокий риск" : "есть риски"}</i> · ` : ""}${es.length > 1 ? `${es.length} ${plural(es.length, "путь", "пути", "путей")}` : esc(r.short.toLowerCase())}${!e.risk.length && T.army(d, r.cc)?.level === "high" ? ` · <i class="rt-r hi">призывнику не ехать</i>` : ""}</small></span><span class="rc-s"><b>от ${eur(r.startEUR)}</b><small class="${gap > 0 ? "lack" : "enough"}">${gap > 0 ? `не хватает ${eur(gap)}` : "хватает"}</small></span></button>`;
    }

    // ---------- План ----------
    const steps = (r) => T.plan(r.id, r.steps, r.id === main ? "Шаги" : r.title);
    function radio(kind, e) {
      const on = sel[kind] === e.r.id;
      return `<button type="button" class="pk" data-pick="${kind}" data-id="${esc(e.r.id)}" aria-pressed="${on}"><i aria-hidden="true"></i><span><b>${esc(e.r.title)}</b><small>${e.r.cc !== all0(main)?.r.cc ? esc(e.c.name) + " · " : ""}от ${eur(e.r.startEUR)} · ${e.ready ? "можно сейчас" : e.fatal ? "не подходит" : isFinite(e.months) ? "через " + mon(e.months) : "нужны накопления"}</small></span></button>`;
    }
    // Документы в том же виде, что и шаги: галочка — «готово», справа цена и срок
    function docs(p) {
      const list = need(p), n = list.filter((b) => b.done).length;
      return `<div class="plan docs"><p class="plan-h"><b>Документы</b> <span class="plan-n">готово ${n} из ${list.length}</span></p><span class="plan-bar"><i style="width:${(100 * n) / list.length}%"></i></span>
        <ol>${list.map((b) => `<li><label><input type="checkbox" value="doc.${esc(b.id)}"${b.done ? " checked" : ""}${b.have ? " disabled" : ""}><span class="dc"><span>${esc(b.title)}${b.why && !b.done ? ` <em>${b.why}</em>` : ""}</span><small>${b.have ? "уже есть" : `${b.rub ? b.rub.toLocaleString("ru-RU") + " ₽" : "бесплатно"} · до ${days(b.days[1])}`}</small></span></label></li>`).join("")}</ol></div>`;
    }
    let last = [];
    const all0 = (id) => last.find((x) => x.r.id === id);

    function planHTML(p, all) {
      const M = all.find((x) => x.r.id === main), s = summary(p, all), cc = M.r.cc, isNext = NEXT.includes(M.r.type);
      const entries = all.filter((x) => ENTRY.includes(x.r.type) && ((x.r.cc === cc && !x.fatal) || x.r.id === sel.entry));
      const nexts = all.filter((x) => NEXT.includes(x.r.type) && ((x.r.cc === cc && !x.fatal) || x.r.id === sel.next));
      const orgs = (d.orgs || []).filter((o) => o.for.some((f) => (p.risks || []).includes(f)));
      return `
        ${narrow.matches ? `<div class="pl-top"><i aria-hidden="true"></i><button type="button" id="pl-back">← Назад к списку</button></div>` : ""}
        <header class="pl-h">
          <p class="pl-c">${flag(cc)}<a href="strana.html?c=${esc(cc)}">${esc(M.c.name || "")}</a></p>
          <h3>${esc(M.r.title)}</h3>
          <dl class="pl-k"><div><dt>На старт</dt><dd>${eur(s.total)}</dd></div><div><dt>Срок подготовки</dt><dd>${s.term}</dd>${s.N && intake(s.N.r) ? `<dd class="pl-w">приём ${esc(intake(s.N.r))}</dd>` : s.pace ? `<dd class="pl-w calm">${s.pace.replace(" €", "\u00a0€")}</dd>` : ""}</div><div><dt>Риск</dt><dd class="risk ${s.lvl[1]}">${s.lvl[0]}</dd></div></dl>
        </header>
        ${s.gaps.length ? `<div class="pl-gap"><b>Чего не хватает</b><ul>${s.gaps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        <section class="pl-s s0"><h4><span>1</span>Что сделать в России</h4>
          ${docs(p)}
        </section>
        <section class="pl-s s1"><h4><span>2</span>Как уехать</h4>
          ${isNext && entries.length > 1 ? `<div class="pks">${entries.map((e) => radio("entry", e)).join("")}</div>` : ""}
          ${s.E ? steps(s.E.r) : `<p class="pl-n">Правила въезда — на странице <a href="strana.html?c=${esc(cc)}">страны</a>.</p>`}
          ${M.c.firstWeek?.length ? `<details class="pl-w1"${week ? " open" : ""}><summary>Первая неделя на месте</summary><ul class="tips">${M.c.firstWeek.map((x) => `<li>${T.lead(x)}</li>`).join("")}</ul></details>` : ""}
        </section>
        <section class="pl-s s2"><h4><span>3</span>Как остаться</h4>
          ${isNext ? "" : nexts.length ? `<p class="pl-n">${s.N ? "Нажмите ещё раз, чтобы убрать." : "Можно решить на месте или выбрать сразу:"}</p><div class="pks">${nexts.map((e) => radio("next", e)).join("")}</div>` : `<p class="pl-n">${M.r.type === "asylum" ? "Остаться помогает само ходатайство об убежище: оно в шагах выше." : `Отдельных проверенных путей для этой страны пока нет. Что известно — на странице <a href="strana.html?c=${esc(cc)}">страны</a>.`}</p>`}
          ${s.N ? steps(s.N.r) : ""}
        </section>
        <section class="pl-b"><h4>Бюджет и риски</h4>
          <ul class="sum-l">
            ${[s.E, s.N].filter(Boolean).map((m) => `<li><span>${esc(m.r.title)}</span><b>${s.counted.has(m.r.id) ? eur(m.r.startEUR) : "уже учтено"}</b></li>`).join("")}
            <li class="tot"><span>Итого на старт</span><b>${eur(s.total)}<small>≈ ${Math.round((s.total * rate) / 1000).toLocaleString("ru-RU")} тыс. ₽</small></b></li>
            ${s.docsRUB ? `<li class="res"><span>Отдельно: документы в России</span><b>${s.docsRUB.toLocaleString("ru-RU")} ₽</b></li>` : ""}
            ${s.reserve ? `<li class="res"><span>Отдельно: запас на билет обратно</span><b>${eur(s.reserve)}</b></li>` : ""}
          </ul>
          ${s.before.length || s.special.length ? `<div class="pits special"><p><b>Особые риски</b></p><ul>${s.before.map((k) => `<li><b>${esc(k.short)}, до выезда:</b> ${esc(k.before)}</li>`).join("")}${s.special.map((x) => `<li><b class="risk ${T.LEVEL[x.c.level]?.[1]}">${esc(x.name)} · ${esc(x.k.short)}:</b> ${esc(x.c.text)}</li>`).join("")}</ul><p class="small"><a href="bezopasnost.html#riski">Источники и что проверить</a></p></div>` : ""}
          ${orgs.length ? `<p class="pl-n"><b>Помогут бесплатно:</b> ${orgs.map((o) => o.url ? `<a href="${esc(o.url)}" rel="noopener noreferrer" target="_blank">${esc(o.name)}${o.agent ? "*" : ""}</a>` : `<a href="bezopasnost.html#pomosh">${esc(o.name)}</a>`).join(", ")}.${orgs.some((o) => o.agent) ? ` <span class="small">* В реестре иноагентов РФ.</span>` : ""}</p>` : ""}
          ${s.warn.length ? `<div class="pits"><p><b>Подводные камни</b></p><ul>${s.warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
          ${(p.risks || []).length ? "" : `<p class="pl-n">Военнообязанный, есть дела или вы ЛГБТ+? <button type="button" class="linklike" data-more-open>Отметьте это</button> — покажем риски по странам и кто поможет.</p>`}
        </section>
        <details class="pl-d"${more ? " open" : ""}><summary>Условия, виза и источники</summary>
          ${T.facts(M.r)}${T.proof(d, M.r, false)}
        </details>
        <div class="pl-a">
          <a class="btn2 hot" id="rs-tg" target="_blank" rel="noopener noreferrer">Отправить в Telegram</a>
          <button type="button" class="btn2 quiet" id="rs-copy">Скопировать ссылку</button>
          <p><button type="button" class="linklike" id="rs-pdf">Сохранить PDF</button> · <a id="rs-cmp" href="marshrut.html">Сравнить с другим планом</a></p>
          <p class="small" id="rs-note" aria-live="polite">План и отметки хранятся только в ссылке, на сервер они не уходят.</p>
        </div>`;
    }
    let week = false; // раскрыта ли «Первая неделя»
    let more = false; // раскрыты ли условия: не закрываем при пересчёте

    function links(p, s) {
      const extra = new URLSearchParams();
      extra.set("a", code());
      if (p.zagran !== "no") extra.set("zg", "1");
      if (p.ground) extra.set("land", "1");
      if (p.risks?.length) extra.set("r", p.risks.join("."));
      extra.set("sav", p.savings); extra.set("age", p.age);
      const dn = need(p).filter((b) => b.done && !b.have).map((b) => b.id);
      if (dn.length) extra.set("dn", dn.join("."));
      $("rs-cmp").href = "marshrut.html#" + extra;
      $("rs-tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: shareURL(), text: `Мой план переезда: ${eur(s.total)}, выехать ${s.when}. Проверьте, нет ли подводных камней` });
    }
    // В ссылке план есть всегда, даже если его подобрал сайт
    function shareURL() {
      const q = new URLSearchParams(location.hash.slice(1));
      q.set("a", code()); q.set("m", main);
      return location.origin + location.pathname + "#" + q;
    }

    // ---------- Отрисовка ----------
    function notes(p) {
      const minor = p.age < 18 ? `<p class="warn17"><b>Вам меньше 18.</b> Для выезда без родителей нужно нотариальное согласие одного из них, а снять жильё, открыть счёт или подписать договор за границей без взрослого почти невозможно. Большинство путей откроются с 18 — <a href="podgotovka.html">используйте время на подготовку</a>. Если дома небезопасно — <a href="bezopasnost.html#do18">что можно сделать до 18</a>.</p>` : "";
      const urg = p.urgent ? `<div class="urgent-box"><p><b>Срочный режим.</b> Показываем только то, куда можно выехать в любой день: без виз и приёмных кампаний. Перед выездом проверьте на Госуслугах, нет ли у вас ограничений на выезд из России.</p>
        <p><a class="btn2 hot" href="srochno.html">Куда уехать завтра и что взять →</a> <a class="btn2" href="bezopasnost.html">Если дома небезопасно →</a></p></div>` : "";
      return minor + urg;
    }
    function render() {
      const p = T.profile(), all = rate_(p), list = all.filter((e) => fits(e, p));
      last = all;
      $("rs-notes").innerHTML = notes(p);
      const groups = TABS.map(([id, name, f]) => ({ id, name, list: list.filter(f) }));
      const at = (id) => groups.find((g) => g.id === id && g.list.length);
      const holds = !auto && groups.find((g) => g.list.some((e) => e.r.id === main));
      const cur = at(tab) || holds || groups.find((g) => g.list.length);
      $("tabs").hidden = !list.length;
      $("tabs").innerHTML = groups.map((g) => `<button type="button" data-tab="${g.id}" aria-pressed="${g === cur}"${g.list.length ? "" : " disabled"}>${g.name}<sup>${g.list.length}</sup></button>`).join("");
      const act = $("tabs").querySelector("[aria-pressed=true]");
      if (act) $("tabs").scrollLeft = act.offsetLeft - 20;
      if (!cur) {
        $("rs-list").innerHTML = `<div class="empty"><p>По этим ответам совпадений нет. Выберите «всё подряд» в поле «Что ищу» или проверьте возраст.</p><p><button type="button" class="btn2" data-reset>Сбросить ответы</button></p></div>`;
        open = false; sheet(); plan.hidden = true;
        return;
      }
      if (auto) { sel = { entry: null, next: null }; choose(cur.list[0].r.id, all); }
      const home = narrow.matches ? document.body : $("rs-list").parentNode;
      if (plan.parentNode !== home) { home === document.body ? home.insertBefore(plan, $("qexit")) : home.append(plan); }
      sheet();
      // Выбранный путь мог уйти из вкладки или перестать подходить: показываем его первым, чтобы план не остался без карточки
      const M = all.find((e) => e.r.id === main), lost = !cur.list.includes(M);
      const regs = REG.filter(([id]) => cur.list.some((e) => regOf(e) === id));
      if (region && !regs.some(([id]) => id === region)) region = "";
      const byC = new Map();
      for (const e of cur.list) if (!region || regOf(e) === region) byC.has(e.r.cc) ? byC.get(e.r.cc).push(e) : byC.set(e.r.cc, [e]);
      const rows = [...byC.values()], few = 8;
      // На телефоне длинный список сворачиваем, на компьютере он листается внутри себя
      const cut = narrow.matches && !allRoutes && rows.length > few + 1 && rows.findIndex((es) => es.some((e) => e === M)) < few;
      const shown = cut ? rows.slice(0, few) : rows, rest = rows.length - shown.length;
      const y = $("rs-list").scrollTop;
      $("rs-list").innerHTML = (regs.length > 1 ? `<div class="rc-reg" role="group" aria-label="Часть света">${[["", "Все"], ...regs].map(([id, n]) => `<button type="button" data-reg="${id}" aria-pressed="${id === region}">${n}</button>`).join("")}</div>` : "")
        + (lost ? `<p class="rt-l">Ваш выбор</p>${routeCard(M, p)}<p class="rt-l">В этой вкладке</p>` : "") + shown.map((es) => countryRow(es, p)).join("")
        + (rest ? `<button type="button" class="btn2 quiet rt-more" data-all>Показать ещё ${rest} ${plural(rest, "страну", "страны", "стран")}</button>` : "");
      $("rs-list").scrollTop = y;
      plan.innerHTML = planHTML(p, all);
      links(p, summary(p, all));
    }
    // Шторка на телефоне. «Быстрый выход» остаётся поверх неё, поэтому это не <dialog>.
    // Запись в историю не добавляем: иначе после быстрого выхода «Назад» вернул бы сюда
    const shade = document.createElement("div");
    shade.className = "pl-shade"; shade.hidden = true;
    document.body.append(shade);
    function sheet() {
      const up = narrow.matches && open;
      plan.classList.toggle("sheet", narrow.matches);
      plan.hidden = narrow.matches && !open;
      shade.hidden = !up;
      document.body.classList.toggle("sheet-on", up);
      for (const el of [$("bar"), $("top"), document.querySelector("main"), $("foot")]) el.inert = up;
      if (narrow.matches) { plan.setAttribute("role", "dialog"); plan.setAttribute("aria-modal", "true"); } else { plan.removeAttribute("role"); plan.removeAttribute("aria-modal"); }
    }
    function closeSheet() {
      if (!open) return;
      open = false; sheet();
      $("rs-list").querySelector(`[data-main="${main}"]`)?.focus({ preventScroll: true });
    }
    shade.addEventListener("click", closeSheet);
    // Смахнуть вниз за верхний край
    let y0 = null;
    plan.addEventListener("touchstart", (ev) => { y0 = ev.target.closest(".pl-top") ? ev.touches[0].clientY : null; }, { passive: true });
    plan.addEventListener("touchmove", (ev) => { if (y0 != null) plan.style.transform = `translateY(${Math.max(0, ev.touches[0].clientY - y0)}px)`; }, { passive: true });
    plan.addEventListener("touchend", (ev) => { if (y0 == null) return; const dy = ev.changedTouches[0].clientY - y0; y0 = null; plan.style.transform = ""; if (dy > 70) closeSheet(); });

    // Перерисовка не должна сбрасывать фокус клавиатуры
    function redraw() {
      const f = document.activeElement?.closest?.("[data-main], [data-pick], [data-tab]");
      const key = f && ["main", "tab"].filter((k) => f.dataset[k]).map((k) => `[data-${k}="${f.dataset[k]}"]`)[0] || (f && `[data-pick="${f.dataset.pick}"][data-id="${f.dataset.id}"]`);
      render();
      if (key) document.querySelector(key)?.focus({ preventScroll: true });
    }

    document.addEventListener("click", (ev) => {
      const t = ev.target.closest("#route button, #rs-plan button");
      if (!t) return;
      if (t.id === "pl-back") { closeSheet(); return; }
      if ("moreOpen" in t.dataset) { open = false; sheet(); return; } // дальше панель откроет app.js
      if (t.dataset.tab) { tab = t.dataset.tab; allRoutes = false; $("rs-list").scrollTop = 0; redraw(); return; }
      if ("reg" in t.dataset) { region = t.dataset.reg; allRoutes = false; $("rs-list").scrollTop = 0; render(); $("rs-list").querySelector(`[data-reg="${region}"]`)?.focus({ preventScroll: true }); return; }
      if ("all" in t.dataset) { allRoutes = true; render(); $("rs-list").querySelectorAll(":scope > .rt, :scope > .rc-g")[8]?.focus?.({ preventScroll: true }); return; }
      if (t.dataset.main) {
        const id = t.dataset.main;
        if (id !== main) { choose(id, last); more = false; }
        auto = false; open = narrow.matches;
        save(); redraw();
        if (narrow.matches) { plan.scrollTop = 0; $("pl-back").focus({ preventScroll: true }); return; }
        const top = plan.getBoundingClientRect().top;
        if (top < $("bar").offsetHeight || top > innerHeight * .6) plan.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return;
      }
      if (t.dataset.pick) {
        const { pick, id } = t.dataset;
        auto = false;
        if (pick === "entry") sel.entry = id;
        else sel.next = sel.next === id ? null : id;
        save(); redraw();
        return;
      }
      if (t.id === "rs-pdf") { print(); return; }
      if (t.id === "rs-copy") {
        navigator.clipboard?.writeText(shareURL()).then(() => { $("rs-note").textContent = "Ссылка скопирована. В ней весь план и ваши ответы."; }, () => { save(); $("rs-note").textContent = "Скопируйте адрес из строки браузера."; });
      }
    });
    plan.addEventListener("toggle", (ev) => { if (ev.target.classList.contains("pl-d")) more = ev.target.open; if (ev.target.classList.contains("pl-w1")) week = ev.target.open; }, true);
    // Отметки шагов попадают в адрес: обновляем и ссылку для Telegram
    plan.addEventListener("change", (ev) => setTimeout(() => {
      if (ev.target.value === "doc.p-zagran") { // паспорт появился: это меняет и ответ выше
        $("zagran").value = "yes";
        $("zagran").dispatchEvent(new Event("change", { bubbles: true }));
        return;
      }
      if (ev.target.value.startsWith("doc.")) { save(); render(); plan.querySelector(`[value="${ev.target.value}"]`)?.focus({ preventScroll: true }); }
      else links(T.profile(), summary(T.profile(), last));
    }, 0));

    // app.js переписывает адрес при каждом ответе, поэтому сохраняем выбор после него
    const again = () => setTimeout(() => { save(); redraw(); }, 0);
    $("form").addEventListener("reset", () => { auto = true; tab = null; open = more = false; main = null; });
    $("form").addEventListener("input", again);
    $("form").addEventListener("change", again);
    document.querySelector(".quick-sum").addEventListener("click", again);
    // При печати лист узкий, как телефон: план при этом не прячем и не переносим
    let printing = false;
    narrow.addEventListener("change", () => { if (printing || matchMedia("print").matches) return; open = false; render(); });
    addEventListener("beforeprint", () => { printing = true; });
    const fit = () => document.documentElement.style.setProperty("--top", $("bar").offsetHeight + "px");
    addEventListener("resize", fit); fit();
    addEventListener("afterprint", () => { printing = false; });
    setTimeout(render, 0); // после app.js: флажки рисков из ссылки уже на месте
  });
}
