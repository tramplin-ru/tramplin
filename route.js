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
  const narrow = matchMedia("(max-width: 900px)");

  data().then((d) => {
    if (!d.routes.length) { $("rs-list").innerHTML = T.REBUILD; return; }
    const rate = d.meta.rubPerEUR || 100;
    const prepList = (d.builder?.prep || []).map((b) => ({ ...b, eur: Math.round(b.rub / rate) }));
    const has = (id) => d.routes.some((r) => r.id === id);
    const plan = $("rs-plan");
    let sel = { prep: [], entry: null, next: null }, main = null, auto = true, prepAuto = true;
    let tab = null;          // вкладка, которую выбрали руками
    let allRoutes = false;   // на телефоне сначала 4 пути, остальные по кнопке
    let open = false;        // на телефоне план раскрывается под карточкой

    // ---------- Адрес ----------
    const q0 = new URLSearchParams(location.hash.slice(1));
    if (q0.has("a")) {
      const [, p = "", e = "", n = ""] = q0.get("a").split("~");
      sel = { prep: p.split(".").filter((id) => prepList.some((x) => x.id === id)), entry: has(e) ? e : null, next: has(n) ? n : null };
      main = [q0.get("m"), sel.next, sel.entry].find((id) => id && (id === sel.entry || id === sel.next)) || null;
      auto = prepAuto = !main;
      open = !!main;
    }
    const code = () => ["Мой план", sel.prep.join("."), sel.entry || "", sel.next || ""].join("~");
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
        const kept = all.find((x) => x.r.id === sel.entry && x.r.cc === e.r.cc);
        const way = kept || all.filter((x) => ENTRY.includes(x.r.type) && x.r.cc === e.r.cc && !x.fatal).sort((a, b) => a.r.startEUR - b.r.startEUR)[0];
        sel = { ...sel, next: id, entry: way?.r.id || null };
      }
    }
    function autoPrep(all, p) {
      // Сами отмечаем только то, без чего не впустят. Остальное подсказываем, чтобы сумма и срок совпадали с карточкой
      const abroad = all.some((x) => (x.r.id === sel.entry || x.r.id === sel.next) && x.c.doc === "foreign");
      sel.prep = p.zagran === "no" && abroad && prepList.some((x) => x.id === "p-zagran") ? ["p-zagran"] : [];
    }

    // ---------- Итог ----------
    function summary(p, all) {
      const E = all.find((x) => x.r.id === sel.entry), N = all.find((x) => x.r.id === sel.next);
      const prep = prepList.filter((x) => sel.prep.includes(x.id) && !(x.id === "p-zagran" && p.zagran === "yes"));
      const moves = [E, N].filter(Boolean);
      // Стартовая сумма пути уже включает дорогу: в одной стране берём наибольшую, а не складываем
      const byC = new Map();
      for (const m of moves) if (!byC.has(m.r.cc) || m.r.startEUR > byC.get(m.r.cc).r.startEUR) byC.set(m.r.cc, m);
      const counted = new Set([...byC.values()].map((m) => m.r.id));
      const prepRUB = prep.reduce((a, b) => a + b.rub, 0);
      const total = [...byC.values()].reduce((a, m) => a + m.r.startEUR, 0) + Math.round(prepRUB / rate);
      // Срок загранпаспорта уже учтён в сроке пути, если страна без него не пускает
      const slow = prep.filter((x) => !(x.id === "p-zagran" && moves.some((m) => m.c.doc === "foreign")));
      const prepDays = slow.length ? Math.max(...slow.map((x) => x.days[1])) : 0;
      const never = moves.some((m) => !m.fatal && !isFinite(m.months));
      const wait = Math.max(0, ...moves.filter((m) => !m.ready && isFinite(m.months)).map((m) => m.months));
      // Нехватка денег — одна строка, по самому дорогому пути; остальное (язык, возраст) — как есть
      const lack = moves.flatMap((m) => m.g.filter((x) => !x.soft));
      const money = lack.filter((x) => x.text.startsWith("Ещё")).sort((a, b) => (b.months || 0) - (a.months || 0))[0];
      const gaps = [...new Set([...(money ? [money.text] : []), ...lack.filter((x) => !x.text.startsWith("Ещё")).map((x) => x.text)])];
      const warn = [];
      const hasZ = p.zagran !== "no" || sel.prep.includes("p-zagran");
      if (!hasZ && moves.some((m) => m.c.doc === "foreign")) warn.push(`Нужен загранпаспорт: ${[...new Set(moves.filter((m) => m.c.doc === "foreign").map((m) => m.c.name))].join(", ")} не пускает по внутреннему. Отметьте его в шаге 1.`);
      if (!hasZ && moves.some((m) => m.c.doc === "internal")) warn.push("Въехать можно по внутреннему паспорту, но для банка, регистрации и ВНЖ нужен загранпаспорт: лучше оформить до выезда.");
      if (p.zagran === "short") warn.push("Загранпаспорт скоро истекает: проверьте, сколько он должен действовать после въезда.");
      if (E && E.c.visaFreeDays && E.c.visaFreeDays < 90 && !(N && N.r.cc === E.r.cc)) warn.push(`${E.c.name}: без визы только ${days(E.c.visaFreeDays)} — выберите, как остаться, в шаге 3.`);
      if (N && E && N.r.cc !== E.r.cc) warn.push(`Шаг 3 в другой стране (${N.c.name}): это второй переезд, его стоимость добавлена.`);
      if (moves.some((m) => m.r.confidence === "low")) warn.push("Часть данных — ориентир по опыту людей: перепроверьте по источникам.");
      const special = moves.flatMap((m) => m.risk.map((x) => ({ ...x, name: m.c.name }))).filter((x, i, a) => a.findIndex((y) => y.k.code === x.k.code && y.name === x.name) === i);
      const before = (d.risks || []).filter((k) => (p.risks || []).includes(k.code) && k.before);
      const lvl = special.some((x) => x.c.level === "high") ? ["высокий", "hi"] : !special.some((x) => x.c.level === "mid") && warn.length + special.length <= 1 ? ["невысокий", "ok"] : ["средний", "mid"];
      const when = never ? "когда появятся накопления" : wait && wait * 30 >= prepDays ? `через ~${mon(wait)}` : prepDays ? `через ~${days(prepDays)}` : "хоть завтра";
      return { E, N, prep, total, prepRUB, counted, when, gaps, warn, special, before, lvl, reserve: E?.c.flightEUR || N?.c.flightEUR || 0 };
    }

    // Приём не круглый год: показываем его и в карточке, и в плане
    const intake = (r) => NEXT.includes(r.type) && r.window && !/круглый год|в любой/i.test(r.window) ? r.window : "";

    // ---------- Список путей ----------
    const badge = (e) => e.fatal ? `<span class="badge no">не подходит</span>` : e.ready ? `<span class="badge ok">можно сейчас</span>` : `<span class="badge wait">${isFinite(e.months) ? "через " + mon(e.months) : "нужны накопления"}</span>`;
    function routeCard(e) {
      const r = e.r, on = r.id === main && (open || !narrow.matches);
      const hard = e.g.filter((x) => !x.soft);
      const hi = e.risk.some((x) => x.c.level === "high");
      return `<button type="button" class="rt${on ? " on" : ""}" data-main="${esc(r.id)}" ${narrow.matches ? `aria-expanded="${on}"` : `aria-pressed="${on}"`}>
        <span class="rt-c">${flag(r.cc)}${esc(e.c.name || "")}${e.risk.length ? `<span class="rt-r ${hi ? "hi" : "mid"}">${hi ? "высокий риск" : "есть риски"}</span>` : ""}</span>
        <b>${esc(r.title)}</b>
        <span class="rt-m"><span>от ${eur(r.startEUR)}${r.byLand ? " по земле" : ""}</span>${badge(e)}</span>
        ${intake(r) ? `<small>Приём: ${esc(intake(r))}</small>` : ""}
        ${hard.length ? `<small>${esc(hard[0].text.startsWith("Ещё") ? hard[0].text.replace(/^Ещё/, "Не хватает").split(" на старт")[0] : hard[0].text)}</small>` : ""}
      </button>`;
    }

    // ---------- План ----------
    const steps = (r) => T.plan(r.id, r.steps, r.id === main ? "Шаги" : r.title);
    function radio(kind, e) {
      const on = sel[kind] === e.r.id;
      return `<button type="button" class="pk" data-pick="${kind}" data-id="${esc(e.r.id)}" aria-pressed="${on}"><i aria-hidden="true"></i><span><b>${esc(e.r.title)}</b><small>${e.r.cc !== all0(main)?.r.cc ? esc(e.c.name) + " · " : ""}от ${eur(e.r.startEUR)} · ${e.ready ? "можно сейчас" : e.fatal ? "не подходит" : isFinite(e.months) ? "через " + mon(e.months) : "нужны накопления"}</small></span></button>`;
    }
    function prepOpt(b, p) {
      const study = b.id === "p-apost" && last.some((x) => x.r.id === sel.next && ["study", "scholarship"].includes(x.r.type));
      const have = b.id === "p-zagran" && p.zagran === "yes", on = have || sel.prep.includes(b.id);
      return `<button type="button" class="pk box" data-pick="prep" data-id="${esc(b.id)}" aria-pressed="${on}"${have ? " disabled" : ""}><i aria-hidden="true"></i><span><b>${esc(b.title)}</b><small>${have ? "уже есть" : `${b.rub ? b.rub.toLocaleString("ru-RU") + " ₽" : "бесплатно"} · до ${days(b.days[1])}`}${study ? " · понадобится для учёбы" : ""}</small></span></button>`;
    }
    let last = [];
    const all0 = (id) => last.find((x) => x.r.id === id);

    function planHTML(p, all) {
      const M = all.find((x) => x.r.id === main), s = summary(p, all), cc = M.r.cc, isNext = NEXT.includes(M.r.type);
      const entries = all.filter((x) => ENTRY.includes(x.r.type) && ((x.r.cc === cc && !x.fatal) || x.r.id === sel.entry));
      const nexts = all.filter((x) => NEXT.includes(x.r.type) && ((x.r.cc === cc && !x.fatal) || x.r.id === sel.next));
      const orgs = (d.orgs || []).filter((o) => o.for.some((f) => (p.risks || []).includes(f)));
      return `
        <header class="pl-h">
          <p class="pl-c">${flag(cc)}<a href="strana.html?c=${esc(cc)}">${esc(M.c.name || "")}</a></p>
          <h3>${esc(M.r.title)}</h3>
          <dl class="pl-k"><div><dt>На старт</dt><dd>${eur(s.total)}</dd></div><div><dt>Выехать</dt><dd>${s.when}</dd>${s.N && intake(s.N.r) ? `<dd class="pl-w">приём: ${esc(intake(s.N.r))}</dd>` : ""}</div><div><dt>Риск</dt><dd class="risk ${s.lvl[1]}">${s.lvl[0]}</dd></div></dl>
        </header>
        ${s.gaps.length ? `<div class="pl-gap"><b>Чего не хватает:</b><ul>${s.gaps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        <section class="pl-s s0"><h4><span>1</span>Что сделать в России</h4>
          <div class="pks">${prepList.map((b) => prepOpt(b, p)).join("")}</div>
        </section>
        <section class="pl-s s1"><h4><span>2</span>Как уехать</h4>
          ${isNext && entries.length > 1 ? `<div class="pks">${entries.map((e) => radio("entry", e)).join("")}</div>` : ""}
          ${s.E ? steps(s.E.r) : `<p class="pl-n">Правила въезда — на странице <a href="strana.html?c=${esc(cc)}">страны</a>.</p>`}
        </section>
        <section class="pl-s s2"><h4><span>3</span>Как остаться</h4>
          ${isNext ? "" : nexts.length ? `<p class="pl-n">${s.N ? "Нажмите ещё раз, чтобы убрать." : "Можно решить на месте или выбрать сразу:"}</p><div class="pks">${nexts.map((e) => radio("next", e)).join("")}</div>` : `<p class="pl-n">${M.r.type === "asylum" ? "Остаться помогает само ходатайство об убежище: оно в шагах выше." : `Отдельных проверенных путей для этой страны пока нет. Что известно — на странице <a href="strana.html?c=${esc(cc)}">страны</a>.`}</p>`}
          ${s.N ? steps(s.N.r) : ""}
        </section>
        <section class="pl-b"><h4>Бюджет и риски</h4>
          <ul class="sum-l">
            ${s.prep.length ? `<li><span>Документы в России</span><b>${s.prepRUB.toLocaleString("ru-RU")} ₽</b></li>` : ""}
            ${[s.E, s.N].filter(Boolean).map((m) => `<li><span>${esc(m.r.title)}</span><b>${s.counted.has(m.r.id) ? eur(m.r.startEUR) : "уже учтено"}</b></li>`).join("")}
            <li class="tot"><span>Итого на старт</span><b>${eur(s.total)}<small>≈ ${Math.round((s.total * rate) / 1000).toLocaleString("ru-RU")} тыс. ₽</small></b></li>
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
    let more = false; // раскрыты ли условия: не закрываем при пересчёте

    function links(p, s) {
      const extra = new URLSearchParams();
      extra.set("a", code());
      extra.set("b", "План Б~~~");
      if (p.zagran === "yes") extra.set("zg", "1");
      if (p.ground) extra.set("land", "1");
      if (p.risks?.length) extra.set("r", p.risks.join("."));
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
        plan.hidden = true;
        return;
      }
      if (auto) { sel = { prep: [], entry: null, next: null }; choose(cur.list[0].r.id, all); }
      if (prepAuto) autoPrep(all, p);
      const show = !narrow.matches || open;
      plan.hidden = !show;
      if (plan.parentNode !== $("rs-list").parentNode) $("rs-list").after(plan);
      // Выбранный путь мог уйти из вкладки или перестать подходить: показываем его первым, чтобы план не остался без карточки
      const M = all.find((e) => e.r.id === main), lost = !cur.list.includes(M);
      const shown = narrow.matches && !allRoutes && cur.list.indexOf(M) < 4 ? cur.list.slice(0, 4) : cur.list, rest = cur.list.length - shown.length;
      $("rs-list").innerHTML = (lost ? `<p class="rt-l">Ваш выбор</p>${routeCard(M)}<p class="rt-l">В этой вкладке</p>` : "") + shown.map(routeCard).join("")
        + (rest ? `<button type="button" class="btn2 quiet rt-more" data-all>Показать ещё ${rest} ${plural(rest, "путь", "пути", "путей")}</button>` : "");
      if (!show) return;
      plan.innerHTML = planHTML(p, all);
      links(p, summary(p, all));
      if (narrow.matches) $("rs-list").querySelector(`[data-main="${main}"]`).after(plan);
    }
    // Перерисовка не должна сбрасывать фокус клавиатуры
    function redraw() {
      const f = document.activeElement?.closest?.("#route [data-main], #route [data-pick], #route [data-tab]");
      const key = f && ["main", "tab"].filter((k) => f.dataset[k]).map((k) => `[data-${k}="${f.dataset[k]}"]`)[0] || (f && `[data-pick="${f.dataset.pick}"][data-id="${f.dataset.id}"]`);
      render();
      if (key) $("route").querySelector(key)?.focus({ preventScroll: true });
    }

    $("route").addEventListener("click", (ev) => {
      const t = ev.target.closest("button, summary");
      if (!t) return;
      if (t.dataset.tab) { tab = t.dataset.tab; allRoutes = false; if (narrow.matches) open = false; redraw(); return; }
      if ("all" in t.dataset) { allRoutes = true; render(); $("rs-list").querySelectorAll(".rt")[4]?.focus({ preventScroll: true }); return; }
      if (t.dataset.main) {
        const id = t.dataset.main, same = id === main;
        if (narrow.matches) open = !(same && open);
        if (!same) { choose(id, last); more = false; }
        auto = false;
        save(); redraw();
        const el = narrow.matches ? $("rs-list").querySelector(`[data-main="${id}"]`) : plan;
        const top = el.getBoundingClientRect().top, bar = $("bar").offsetHeight;
        if ((open || !narrow.matches) && (top < bar || top > innerHeight * .6)) el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return;
      }
      if (t.dataset.pick) {
        const { pick, id } = t.dataset;
        auto = false;
        if (pick === "prep") { prepAuto = false; sel.prep = sel.prep.includes(id) ? sel.prep.filter((x) => x !== id) : [...sel.prep, id]; }
        else if (pick === "entry") sel.entry = id;
        else sel.next = sel.next === id ? null : id;
        save(); redraw();
        return;
      }
      if (t.id === "rs-pdf") { print(); return; }
      if (t.id === "rs-copy") {
        navigator.clipboard?.writeText(shareURL()).then(() => { $("rs-note").textContent = "Ссылка скопирована. В ней весь план и ваши ответы."; }, () => { save(); $("rs-note").textContent = "Скопируйте адрес из строки браузера."; });
      }
    });
    plan.addEventListener("toggle", (ev) => { if (ev.target.classList.contains("pl-d")) more = ev.target.open; }, true);
    // Отметки шагов попадают в адрес: обновляем и ссылку для Telegram
    plan.addEventListener("change", () => setTimeout(() => links(T.profile(), summary(T.profile(), last)), 0));

    // app.js переписывает адрес при каждом ответе, поэтому сохраняем выбор после него
    const again = () => setTimeout(() => { save(); redraw(); }, 0);
    $("form").addEventListener("reset", () => { auto = prepAuto = true; tab = null; open = more = false; main = null; });
    $("form").addEventListener("input", again);
    $("form").addEventListener("change", again);
    document.querySelector(".quick-sum").addEventListener("click", again);
    narrow.addEventListener("change", render);
    addEventListener("beforeprint", () => { if (plan.hidden) { open = true; render(); } });
    const fit = () => document.documentElement.style.setProperty("--top", $("bar").offsetHeight + "px");
    addEventListener("resize", fit); fit();
    setTimeout(render, 0); // после app.js: флажки рисков из ссылки уже на месте
  });
}
