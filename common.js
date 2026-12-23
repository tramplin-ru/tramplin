"use strict";
// Общее для всех страниц: шапка, подвал, тема, данные, карточки путей.
window.T = (() => {
  const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const MONTHS_PER_LEVEL = 4; // грубая оценка при интенсивных занятиях
  const LANG = {
    ru: "русский", en: "английский", es: "испанский", de: "немецкий",
    tr: "турецкий", sr: "сербский", ko: "корейский", local: "язык страны",
  };
  const TYPE = { asylum: "гуманитарная виза", live: "жить без визы", nomad: "обмен трудом", study: "учёба", scholarship: "стипендия", volunteer: "волонтёрство", work: "работа" };
  const VISA = { open: ["визы дают", "ok"], restricted: ["виза с условиями", "warn"], unknown: ["визу проверить", "warn"], closed: ["закрыто", "warn"] };
  const STATUS = { open: "открыто", restricted: "с условиями", unknown: "проверить", closed: "закрыто" };
  const CONF = { high: "Проверено по официальным правилам", medium: "Частично проверено по официальным источникам", low: "Ориентир по опыту людей — проверьте перед поездкой" };
  const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  const monthOf = (iso) => { const [y, m] = String(iso).split("-"); return m ? `${MONTHS[+m - 1]} ${y}` : ""; };
  // В шапке только главное, остальное — в панели «Все разделы»
  const PAGES = [
    ["route", "podbor.html", "Маршрут"],
    ["calc", "raschet.html", "Расчёт"],
    ["countries", "strany.html", "Страны"],
    ["compare", "sravnit.html", "Сравнение"],
  ];

  const $ = (id) => document.getElementById(id);
  const lvl = (l) => LEVELS.indexOf(l);
  const eur = (n) => Math.round(n).toLocaleString("ru-RU") + " €";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const date = (iso) => iso.split("-").reverse().join(".");
  const months = (n) => {
    const m = n % 10, h = n % 100;
    return `${n} ${m === 1 && h !== 11 ? "месяц" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "месяца" : "месяцев"}`;
  };

  // ---------- Шапка и подвал ----------
  const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1.5" y="1.5" width="29" height="29" rx="9"/><path d="M7 23h9l9-12"/></svg>Трамплин`;
  // Пока база пересобирается и страны вносятся по одной
  const REBUILD = `<div class="rebuild"><p><b>Базу собираем заново.</b> Мы убрали всё, что не перепроверено, и добавляем страны и программы по одной — только то, что точно известно, с официальным источником.</p><p class="small">А пока полезное без привязки к стране: <a href="podgotovka.html">план подготовки</a>, <a href="zhilyo.html">где жить дёшево</a>, <a href="shablony.html">шаблоны писем</a>.</p></div>`;

  // Чат попутчиков. Пока пусто: блоки показываются с пометкой «скоро».
  // Когда появится настоящий чат, впишите ссылку сюда, например "https://t.me/…".
  const COMPANIONS = "https://t.me/+iPWxVHC1Uuw4MzM6";
  const CHANNEL = "https://t.me/tramplin_ru";
  const TG_ICO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4L3 11l6 2 2 7 3-4 5 4z M9 13l8-6"/></svg>`;
  function companions(where) {
    const live = !!COMPANIONS;
    return `<div class="buddy${live ? "" : " soon"}">
      <p><b>Вдвоём дешевле и спокойнее.</b> ${esc(where)} В чате попутчиков ищут, с кем поехать, снять комнату на двоих или вместе податься на программу.</p>
      ${live ? `<p class="buddy-a"><a class="btn2 main" href="${esc(COMPANIONS)}" rel="noopener noreferrer" target="_blank">Чат попутчиков в Telegram →</a> <a class="btn2" href="${CHANNEL}" rel="noopener noreferrer" target="_blank">Канал с обновлениями</a> <a class="rules-l" href="o-proekte.html#pravila">Правила чата</a></p>` : `<span class="btn2 off" aria-disabled="true">Чат попутчиков · скоро</span>`}
      <p class="small">Только быт: дорога, жильё, документы. Никому не отдавайте паспорт и деньги вперёд, встречайтесь в людных местах.</p>
    </div>`;
  }

  // Значки разделов в заголовках страниц
  const ICONS = {
    "strany.html": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    "raschet.html": '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2M8 18h2M14 18h2"/>',
    "podgotovka.html": '<path d="M9 5h10M9 12h10M9 19h10M4 5l1 1 2-2M4 12l1 1 2-2M4 19l1 1 2-2"/>',
    "kochevaya.html": '<path d="M12 3l7 18-7-4-7 4z"/>',
    "shablony.html": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    "srochno.html": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
    "zhilyo.html": '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
    "sravnit.html": '<path d="M12 4v16M5 20h14M6 8h12M6 8l-3 6h6zM18 8l-3 6h6z"/>',
    "istochniki.html": '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6"/>',
    "marshrut.html": '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>',
    "bezopasnost.html": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    "o-proekte.html": '<path d="M5 18h7l7-10"/><rect x="3" y="3" width="18" height="18" rx="5"/>',
  };
  function chrome() {
    const page = document.body.dataset.page;
    const navA = ([id, href, name]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${name}</a>`;
    $("bar").innerHTML = `
      <a class="logo" href="./" aria-label="Трамплин, на главную">${logo}</a>
      <nav aria-label="Главное меню">${PAGES.map(navA).join("")}</nav>
      <button id="burger" class="burger${PAGES.some((p) => p[0] === page) ? "" : " on"}" type="button" aria-label="Все разделы" aria-expanded="false" aria-controls="mnav"><b><span class="b-o">Все разделы</span><span class="b-c" aria-hidden="true">Закрыть</span></b><i><span></span><span></span><span></span></i></button>
      <button id="sbtn" class="sbtn" type="button" aria-label="Поиск по сайту" title="Поиск: Ctrl+K или /"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span>Поиск</span></button>
      <button id="theme" class="theme" type="button" aria-label="Переключить тему">
        <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>
        <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
      </button>`;
    $("bar").insertAdjacentHTML("afterend", `<div id="mnav" class="mnav" hidden></div>`);
    const FOOT_NAV = [["podbor.html", "Подбор путей"], ["marshrut.html", "Сравнить планы"], ["strany.html", "Все страны"], ["sravnit.html", "Сравнить страны"], ["vezd.html", "Без визы и запреты"], ["raschet.html", "Калькулятор переезда"], ["s-nulya.html", "Если сейчас 0 ₽"], ["podgotovka.html", "План подготовки"], ["shablony.html", "Шаблоны писем"], ["srochno.html", "Уехать срочно"], ["bezopasnost.html", "Если дома небезопасно"], ["bezopasnost.html#pomosh", "Кто помогает"], ["zhilyo.html", "Где жить дёшево"], ["istochniki.html", "Источники"], ["o-proekte.html", "О проекте"]];
    const here = location.pathname.split("/").pop() || "./";
    const LOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>', PIN = '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
    const RUB = '<path d="M9 20V4h5.5a4.5 4.5 0 0 1 0 9H6M6 16.5h8"/>', BAN = '<circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/>';
    const MNAV = [
      ["Инструменты", "", [
        ["podbor.html", "Маршрут", "Пошаговый план переезда под вашу ситуацию", PIN],
        ["raschet.html", "Расчёт", "Бюджет на дорогу и первые месяцы"],
        ["s-nulya.html", "Если сейчас 0 ₽", "Как собрать первые деньги за 8 недель", RUB],
        ["marshrut.html", "Сравнить планы", "Два плана рядом: деньги, сроки, риски"]]],
      ["База знаний", "", [
        ["strany.html", "Страны", "Условия въезда, легализация и цены"],
        ["sravnit.html", "Сравнить страны", "До трёх стран в одной таблице"],
        ["vezd.html", "Без визы и запреты", "Где виза не нужна и куда не пускают", BAN],
        ["podgotovka.html", "Подготовка", "Документы, деньги и чек-лист до отъезда"],
        ["zhilyo.html", "Где жить", "Жильё за помощь, хостелы и комнаты"]]],
      ["Экстренное и о проекте", " warm", [
        ["srochno.html", "Срочно", "Если уехать нужно прямо сейчас", "", "SOS"],
        ["bezopasnost.html", "Если дома небезопасно", "Как уйти, не оставить следов и кто поможет"],
        ["o-proekte.html", "О проекте", "Как работает Трамплин и откуда данные"],
        ["o-proekte.html#privatnost", "Безопасность данных", "Что сайт знает о вас: почти ничего", LOCK]]]];
    const cur = (href) => href === here || (here === "index.html" && href === "./") ? ' aria-current="page"' : "";
    $("mnav").innerHTML = `<nav class="mnav-in" aria-label="Все разделы">${MNAV.map(([h, cls, l]) => `<div class="mnav-g${cls}"><h3>${h}</h3>${l.map(([href, t, sub, ico, tag]) => `<a href="${href}"${cur(href)}${tag ? ' class="sos"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ico || ICONS[href] || ""}</svg><b>${t}${tag ? `<em>${tag}</em>` : ""}</b><small>${sub}</small></a>`).join("")}</div>`).join("")}
      <div class="mnav-f"><a class="mnav-tg" href="${CHANNEL}" rel="noopener noreferrer" target="_blank">${TG_ICO} Канал в Telegram: обновления правил въезда</a>
        <a href="shablony.html"${cur("shablony.html")}>Шаблоны писем</a><a href="istochniki.html"${cur("istochniki.html")}>Источники</a>
        <button type="button" class="mnav-x" id="mnav-x">Быстрый выход <kbd>Esc</kbd></button></div></nav>`;
    $("mnav-x").addEventListener("click", quickExit);
    const setMenu = (open) => {
      barH();
      $("mnav").hidden = !open;
      $("burger").setAttribute("aria-expanded", open);
      $("bar").classList.toggle("open", open);
      if (open) document.documentElement.classList.toggle("has-bar", innerWidth > document.documentElement.clientWidth); // чтобы шапка не прыгала
      document.documentElement.classList.toggle("menu-open", open);
      $("burger").setAttribute("aria-label", open ? "Закрыть меню" : "Все разделы");
    };
    const barH = () => document.documentElement.style.setProperty("--bar-h", $("bar").offsetHeight + "px");
    barH(); addEventListener("resize", barH);
    $("burger").addEventListener("click", () => setMenu($("mnav").hidden));
    $("mnav").addEventListener("click", (e) => { if (e.target.closest("a") || e.target === $("mnav")) setMenu(false); }); // клик по затемнению закрывает
    $("bar").addEventListener("click", (e) => { if (!$("mnav").hidden && e.target.closest("#sbtn, a")) setMenu(false); });
    $("mnav").addEventListener("focusout", (e) => { if (e.relatedTarget && !$("mnav").contains(e.relatedTarget) && !$("bar").contains(e.relatedTarget)) setMenu(false); });
    $("foot").innerHTML = `
      <div class="f-cols">
        <div><a class="logo" href="./">${logo}</a>
          <p>Некоммерческий гайд для граждан России. Собираем пути переезда, которые реально открыты россиянам, — для тех, кому помочь некому.</p>
          <p class="f-safe">Без трекеров, cookies и регистрации. Мы не просим почту и телефон, а ответы в анкете остаются в вашем браузере. <a href="o-proekte.html#privatnost">Подробнее</a></p>
          <p class="f-tg"><a href="${CHANNEL}" rel="noopener noreferrer" target="_blank">Канал в Telegram: обновления правил →</a><br>${COMPANIONS ? `<a href="${esc(COMPANIONS)}" rel="noopener noreferrer" target="_blank">Чат попутчиков →</a> · <a href="o-proekte.html#pravila">правила</a>` : `Чат попутчиков <span class="soon-tag">скоро</span>`}</p></div>
        <nav class="f-nav" aria-label="Разделы"><h3>Разделы</h3>${FOOT_NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
      </div>
      <div class="f-sub">
        <span>2026 · Трамплин · гайд для граждан России. Не юридическая консультация: правила меняются, перед поездкой сверяйтесь с официальным источником по ссылке у каждого пути.</span>
        <a href="https://github.com/tramplin-ru/tramplin/issues/new" rel="noopener noreferrer" target="_blank">Сообщить об ошибке или предложить путь</a>
        <a href="${COMPANIONS}" rel="noopener noreferrer" target="_blank">Спросить в чате</a>
      </div>`;

    // Быстрый выход: кнопка в углу и клавиша Esc
    document.body.insertAdjacentHTML("beforeend", `<button type="button" class="qexit noprint" id="qexit" title="Мгновенно уйти на нейтральный сайт. Клавиша Esc" aria-label="Быстрый выход"><span class="q-l">Быстрый выход</span><span class="q-s">Выйти</span> <kbd>Esc</kbd></button>`);
    $("qexit").addEventListener("click", quickExit);
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") quickExit(); });

    const file = location.pathname.split("/").pop() || "index.html";
    const h1 = document.querySelector(".ph > h1");
    if (h1 && ICONS[file]) h1.insertAdjacentHTML("afterbegin", `<span class="h-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[file]}</svg></span>`);

    // Соседние страницы раздела: переключатель под заголовком
    const near = [[["strany.html", "Все страны"], ["sravnit.html", "Сравнить"], ["vezd.html", "Без визы и запреты"]], [["raschet.html", "Расчёт"], ["s-nulya.html", "Если сейчас 0 ₽"]]].find((g) => g.some(([h]) => h === file));
    if (near) document.querySelector(".ph")?.insertAdjacentHTML("beforeend", `<nav class="subnav" aria-label="Страницы раздела">${near.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`);

    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const t = document.documentElement.dataset.theme;
      const dark = t ? t === "dark" : media.matches;
      document.documentElement.classList.toggle("is-dark", dark);
      $("theme").setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
    };
    $("theme").addEventListener("click", () => {
      const next = document.documentElement.classList.contains("is-dark") ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("theme", next);
      apply();
    });
    media.addEventListener("change", apply);
    apply();
  }

  // Вкладки на странице: [data-p] в панели переключают <section class="tab-p">.
  // Якорь на панель или на что-то внутри неё (#if-wrong) открывает нужную вкладку.
  function tabs(barId) {
    const bar = document.getElementById(barId); if (!bar) return;
    const btns = [...bar.querySelectorAll("[data-p]")];
    const panels = btns.map((b) => document.getElementById(b.dataset.p)).filter(Boolean);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (id, scroll) => {
      panels.forEach((p) => { p.hidden = p.id !== id; });
      btns.forEach((b) => { b.setAttribute(b.getAttribute("role") === "tab" ? "aria-selected" : "aria-current", b.dataset.p === id); });
      if (scroll) (bar.dataset.scroll ? document.getElementById(id) : bar).scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    };
    const fromHash = () => {
      const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const p = el && panels.find((x) => x === el || x.contains(el));
      if (!p) return false;
      show(p.id);
      requestAnimationFrame(() => (p === el ? bar : el).scrollIntoView({ block: "start" }));
      return true;
    };
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]"); if (!b) return;
      e.preventDefault();
      show(b.dataset.p, true);
      history.replaceState(null, "", "#" + b.dataset.p);
    });
    bar.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const n = btns[(i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
      n.focus(); n.click();
    });
    addEventListener("hashchange", fromHash);
    if (!fromHash()) show(panels[0].id);
  }

  // Уходит на нейтральную страницу и заменяет запись в истории вкладки, чтобы «Назад» не вернул сюда.
  // Заодно стирает то немногое, что сайт хранит в браузере: тему и офлайн-копию.
  function quickExit() {
    document.documentElement.style.visibility = "hidden";
    try { localStorage.clear(); sessionStorage.clear(); } catch {}
    try { caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))); } catch {}
    try { navigator.serviceWorker?.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())); } catch {}
    location.replace("https://ya.ru/search/?text=" + encodeURIComponent("рецепт сырников"));
  }

  let cache = null;
  async function data() {
    if (!cache) {
      const res = await fetch("data/routes.json", { cache: "no-store" });
      cache = await res.json();
      GLOSS = cache.glossary || {};
      if ($("updated")) $("updated").textContent = date(cache.meta.updated);
    }
    return cache;
  }
  const country = (d, cc) => d.countries.find((c) => c.cc === cc);
  const flag = (cc, cls = "") => `<img class="fl ${cls}" src="flags/${encodeURIComponent(cc)}.svg" alt="" loading="lazy">`;
  const countryLink = (d, cc) => {
    const c = country(d, cc);
    return c ? `<a class="cl" href="strana.html?c=${esc(cc)}">${flag(cc)}${esc(c.name)}</a>` : "";
  };

  // ---------- Расчёт разрывов ----------
  function gaps(r, p) {
    const out = [];
    const [minAge, maxAge] = r.age;
    if (r.forRisks && !(p.risks || []).some((x) => r.forRisks.includes(x))) out.push({ fatal: true, text: "Только если в России грозит преследование: отметьте «Особые риски»" });
    if (p.age > maxAge) out.push({ fatal: true, text: `Только до ${maxAge + 1} лет` });
    if (p.age < minAge) out.push({ months: (minAge - p.age) * 12, text: `Можно с ${minAge} лет` });
    for (const req of r.languages) {
      const need = lvl(req.level);
      if (need <= 0) continue; // язык учат на месте
      const have = req.lang === "local" ? 0 : Math.max(lvl(p.langs[req.lang] || "A0"), 0);
      if (have < need) {
        const m = (need - have) * MONTHS_PER_LEVEL;
        const n = LANG[req.lang];
        out.push({ months: m, pct: have / need, text: `${n[0].toUpperCase() + n.slice(1)} до ${req.level}: около ${months(m)}` });
      }
    }
    // Загранпаспорт: p.zagran = yes | no | short; r.doc берётся из страны
    if (p.zagran === "no" && r.doc === "foreign") out.push({ months: 1, text: "Оформить загранпаспорт: до 1 месяца по месту жительства, до 3 — не по месту жительства" });
    else if (p.zagran === "no") out.push({ soft: true, text: "Въехать можно и по внутреннему паспорту, но для банка, регистрации и продления нужен загранпаспорт — оформляйте сразу" });
    if (p.zagran === "short") out.push({ soft: true, text: "Паспорт скоро истекает: проверьте на сайте посольства, сколько он должен действовать после въезда" });
    const EDU = { nine: 0, school: 1, college: 1, uni: 2, bachelor: 3 };
    const YEARS = { school: [2], uni: [3, 1], bachelor: [6, 4, 2] }; // сколько лет до нужного образования
    if (r.edu && (EDU[p.edu] ?? 0) < EDU[r.edu]) out.push({ months: 12 * YEARS[r.edu][EDU[p.edu] ?? 0], text: r.eduNote });
    const gap = r.startEUR - p.savings;
    if (gap > 0) {
      const m = p.save > 0 ? Math.ceil(gap / p.save) : Infinity;
      out.push({ months: m, pct: p.savings / r.startEUR, text: `Ещё ${eur(gap)} на старт` + (isFinite(m) ? `: ${months(m)} накоплений` : "") });
    }
    if (r.monthlyEUR > p.income) out.push({ soft: true, text: `На жизнь нужно ~${eur(r.monthlyEUR)} в месяц, у вас ${eur(p.income)}` });
    return out;
  }
  // Дорога по земле: вместо авиабилета считаем поезд или автобус (кроме стипендий, где билет оплачивают).
  // В Армению по земле едут через Грузию: без загранпаспорта этот вариант не подходит.
  const canLand = (c, p) => !!(c?.groundEUR && c.flightEUR) && !(p.zagran === "no" && c.doc === "internal" && c.groundDoc === "foreign");
  function byLand(d, r, p) {
    const c = country(d, r.cc);
    if (!p.ground || r.type === "scholarship" || !canLand(c, p)) return r;
    return { ...r, startEUR: Math.max(0, r.startEUR - (c.flightEUR - c.groundEUR)), byLand: true };
  }
  function evaluate(r, p) {
    const g = gaps(r, p);
    const hard = g.filter((x) => !x.soft);
    return {
      r, g, fatal: g.some((x) => x.fatal),
      months: hard.length ? Math.max(...hard.map((x) => x.months ?? 0)) : 0,
      ready: !g.some((x) => x.fatal) && !hard.length,
    };
  }
  function sticker(e) {
    if (e.ready) return "Можно сейчас";
    if (!isFinite(e.months)) return "Нужны накопления";
    if (e.months <= 12) return `Через ${months(e.months)}`;
    return `Через ~${String(Math.round(e.months / 6) / 2).replace(".", ",")} г.`;
  }

  // Подсказки к терминам: первое вхождение каждого термина в уже экранированном тексте
  let GLOSS = {};
  function gloss(html) {
    const used = new Set(), spans = [];
    for (const [term, tip] of Object.entries(GLOSS)) {
      const re = new RegExp(`(^|[^\\p{L}])(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=[^\\p{L}]|$)`, "iu");
      html = html.replace(re, (m, pre, word) => {
        if (used.has(term)) return m;
        used.add(term);
        spans.push(`<span class="term" tabindex="0" data-tip="${esc(tip)}">${word}</span>`);
        return `${pre}\u0001${spans.length - 1}\u0002`;
      });
    }
    return html.replace(/\u0001(\d+)\u0002/g, (m, i) => spans[i]);
  }
  const DIFF = { easy: "лёгкий старт", medium: "средне", hard: "много бюрократии" };

  // Строка «табло». e: результат evaluate или { r } без расчёта (на странице страны)
  // План с галочками. Отметки живут только в адресе страницы (#done=…), браузер их не хранит.
  function doneSet() { return new Set((new URLSearchParams(location.hash.slice(1)).get("done") || "").split(",").filter(Boolean)); }
  // «SIM-карта: продают в салонах» → жирное начало
  function lead(x) {
    const m = /^([^:.—]{2,28})(?:: | — )(.+)$/s.exec(x);
    if (!m) return esc(x);
    const t = /^[a-z]/.test(m[2]) ? m[2] : m[2][0].toUpperCase() + m[2].slice(1); // адреса сайтов не трогаем
    return `<b>${esc(m[1])}.</b> ${esc(t)}`;
  }
  function plan(id, steps, title) {
    const done = doneSet(), n = steps.filter((_, i) => done.has(`${id}.${i}`)).length;
    return `<div class="plan" data-plan="${esc(id)}">
      <p class="plan-h"><b>${esc(title)}</b> <span class="plan-n">готово ${n} из ${steps.length}</span></p>
      <span class="plan-bar"><i style="width:${(100 * n) / steps.length}%"></i></span>
      <ol>${steps.map((s, i) => `<li><label><input type="checkbox" value="${esc(id)}.${i}"${done.has(`${id}.${i}`) ? " checked" : ""}><span>${Array.isArray(s) ? `<b>${esc(s[0])}.</b> ${gloss(esc(s[1]))}` : gloss(esc(s))}</span></label></li>`).join("")}</ol>
      <p class="small">Отметки сохраняются только в ссылке. Чтобы вернуться к ним, добавьте страницу в закладки или <a href="#" class="plan-copy">скопируйте ссылку</a>.</p>
    </div>`;
  }
  document.addEventListener("change", (ev) => {
    const box = ev.target.closest(".plan input[type=checkbox]");
    if (!box) return;
    const done = doneSet();
    box.checked ? done.add(box.value) : done.delete(box.value);
    const q = new URLSearchParams(location.hash.slice(1));
    done.size ? q.set("done", [...done].join(",")) : q.delete("done");
    history.replaceState(null, "", location.pathname + location.search + "#" + q);
    const wrap = box.closest(".plan"), all = wrap.querySelectorAll("input"), n = [...all].filter((i) => i.checked).length;
    wrap.querySelector(".plan-n").textContent = `готово ${n} из ${all.length}`;
    wrap.querySelector(".plan-bar i").style.width = `${(100 * n) / all.length}%`;
  });
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest(".plan-copy");
    if (!a) return;
    ev.preventDefault();
    navigator.clipboard?.writeText(location.href).then(() => { a.textContent = "ссылка скопирована"; });
  });

  // ---------- Особые риски (воинский учёт, преследование, ЛГБТ) ----------
  // В ссылке хранятся только нейтральные коды: r=1.3
  // Риск для призывников одной короткой фразой: карта, карточки стран, страница страны
  const ARMY = { high: ["не ехать", "hi"], mid: ["осторожно", "mid"], low: ["риск ниже", "ok"] };
  const army = (d, cc) => { const c = (d.risks || []).find((k) => k.code === "1")?.countries?.[cc]; return c && ARMY[c.level] ? { level: c.level, text: c.text, word: ARMY[c.level][0], cls: ARMY[c.level][1] } : null; };
  const LEVEL = { high: ["высокий риск", "hi"], mid: ["есть риски", "mid"], low: ["риск ниже", "ok"] };
  function riskNotes(d, flags, cc) {
    return (d.risks || []).filter((k) => flags.includes(k.code)).map((k) => ({ k, c: k.countries?.[cc] })).filter((x) => x.c);
  }
  function riskChips(d, flags, name = "risk") {
    return (d.risks || []).map((k) => `<label><input type="checkbox" name="${name}" value="${esc(k.code)}"${flags.includes(k.code) ? " checked" : ""}><span>${esc(k.label)}</span></label>`).join("");
  }
  function riskBlock(notes) {
    if (!notes.length) return "";
    return `<div class="risk-box">${notes.map(({ k, c }) => `<p><b class="risk ${LEVEL[c.level]?.[1] || "mid"}">${esc(k.short)}: ${esc(LEVEL[c.level]?.[0] || "")}.</b> ${esc(c.text)}</p>`).join("")}<p class="small"><a href="bezopasnost.html#riski">Что проверить до выезда и источники →</a> · <a href="bezopasnost.html#pomosh">Кто помогает</a></p></div>`;
  }

  // Условия пути и доказательства: общие для карточки страны и плана на главной
  const facts = (r) => `
        ${r.selection ? `<p><b>Что смотрят при отборе.</b> ${gloss(esc(r.selection))}</p>` : ""}
        <ul>${r.facts.map((f) => `<li>${gloss(esc(f))}</li>`).join("")}</ul>
        <p><b>Виза.</b> ${gloss(esc(r.visaNote))}</p>
        <p><b>Сроки.</b> ${esc(r.deadlines)}</p>`;
  function proof(d, r, add = true) {
    const c = country(d, r.cc);
    const src = r.sources.length
      ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(", ")
      : "пока не добавлены";
    return `
        <p class="checked"><b>${esc(CONF[r.confidence] || "Проверено")} · ${esc(monthOf(r.checked))}</b> · <a href="https://github.com/tramplin-ru/tramplin/issues/new?title=${encodeURIComponent("Изменились правила: " + r.title)}" rel="noopener noreferrer" target="_blank">Сообщить, если правила изменились</a></p>
        <p class="small">Источники: ${src}. ${c ? `<a href="strana.html?c=${esc(r.cc)}">Всё про страну ${esc(c.name)}</a> · ` : ""}${add ? `<a href="marshrut.html#add=${esc(r.id)}">Сравнить с другим планом</a>` : ""}</p>`;
  }

  function card(d, e) {
    const { r, g = [] } = e;
    const lang = r.languages.map((l) => lvl(l.level) <= 0 ? `${LANG[l.lang]} (учат на месте)` : `${LANG[l.lang]} ${l.level}`).join(", ");
    const hard = g.filter((x) => !x.fatal);
    const c = country(d, r.cc);
    const tag = !("ready" in e) || e.ready
      ? `<span class="r-tag">от ${eur(r.startEUR)}</span>`
      : `<span class="r-tag ${e.months > 12 ? "far" : "wait"}">${sticker(e)}</span>`;
    // В закрытой карточке приём показываем, только если он не круглый год
    const urgent = r.window && !/круглый год|в любой/i.test(r.window);
    const brief = [`на старт ~${eur(r.startEUR)} (${r.byLand ? "дорога по земле" : "дорога"}, первые взносы и месяцы)`, `язык: ${lang}`, r.difficulty ? DIFF[r.difficulty] : "", r.window ? `${r.type === "live" ? "" : "приём: "}${r.window}` : ""].filter(Boolean).join(" · ");
    return `
    <details class="row">
      <summary>
        <span class="r-c">${flag(r.cc)}<span>${c ? esc(c.name) : ""}</span></span>
        ${tag}
        <b class="r-tt">${esc(r.title)}</b>
        <small class="r-m">${esc(TYPE[r.type] || r.type)}${urgent ? ` · <span class="win">приём ${esc(r.window)}</span>` : ""}${r.support ? ` · <span class="sup-t">есть куратор</span>` : ""}</small>
      </summary>
      <div class="r-body">
        <p class="brief">${esc(brief)}</p>
        ${r.noBlock ? `<p class="noblock">Блок-счёт и справка о крупной сумме на счёте не нужны.</p>` : ""}
        ${r.type === "scholarship" ? `<p class="tip-in"><b>Когда начинать.</b> На стипендии подаются за 8–10 месяцев до учёбы, апостиль на аттестат в России делают от 5 до 25 рабочих дней. <a href="podgotovka.html">План подготовки по месяцам →</a></p>` : ""}
        ${riskBlock(e.risk || [])}
        ${hard.length ? `<p class="gap"><b>Не хватает:</b> ${hard.map((x) => esc(x.text.charAt(0).toLowerCase() + x.text.slice(1))).join("; ")}</p>` : ""}
        ${facts(r)}
        ${r.support ? `<p class="sup-line"><b>Вы не один.</b> ${esc(r.support)}</p>` : ""}
        ${plan(r.id, r.steps, "Что сделать")}
        ${proof(d, r)}
      </div>
    </details>`;
  }

  // Один формат в нескольких странах — одна карточка, внутри выбор страны
  function board(d, list) {
    const groups = new Map();
    for (const e of list) { const k = e.r.type + "|" + e.r.title; groups.has(k) ? groups.get(k).push(e) : groups.set(k, [e]); }
    return `<div class="board">${[...groups.values()].map((g) => g.length === 1 ? card(d, g[0]) : multi(d, g)).join("")}</div>`;
  }
  function multi(d, g) {
    const r = g[0].r, min = Math.min(...g.map((e) => e.r.startEUR)), names = g.map((e) => country(d, e.r.cc)?.name).filter(Boolean);
    const ready = g.filter((e) => !("ready" in e) || e.ready);
    const tag = ready.length ? `<span class="r-tag">от ${eur(Math.min(...ready.map((e) => e.r.startEUR)))}</span>` : `<span class="r-tag wait">${sticker(g.slice().sort((a, b) => a.months - b.months)[0])}</span>`;
    return `
    <details class="row multi">
      <summary>
        <span class="r-c">${g.map((e) => flag(e.r.cc)).join("")}<span>${esc(names.join(", "))}</span></span>
        ${tag}
        <b class="r-tt">${esc(r.title)}</b>
        <small class="r-m">${esc(TYPE[r.type] || r.type)} · ${g.length} ${g.length < 5 ? "страны" : "стран"} на выбор</small>
      </summary>
      <div class="r-body">
        <p class="brief">Один формат в нескольких странах, на старт от ~${eur(min)}. Выберите страну:</p>
        <div class="board">${g.map((e) => card(d, e)).join("")}</div>
      </div>
    </details>`;
  }

  chrome();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  // Подводные камни и общий риск плана. E — как уехать, N — как остаться: { r: путь, c: страна }
  function planRisk(zagran, E, N, special) {
    const moves = [E, N].filter(Boolean), warn = [], v = E?.c.visaFreeDays;
    if (zagran === "no" && !moves.some((m) => m.c.doc === "foreign")) warn.push("Въехать можно по внутреннему паспорту, но для банка, регистрации и ВНЖ нужен загранпаспорт: лучше оформить до выезда.");
    if (zagran === "short") warn.push("Загранпаспорт скоро истекает: проверьте, сколько он должен действовать после въезда.");
    if (v && v <= 90 && !E.r.direct && !(N && N.r.cc === E.r.cc)) warn.push(`${E.c.name}: без визы только ${v} дней — выберите, как остаться.`);
    if (N && E && N.r.cc !== E.r.cc) warn.push(`Остаться вы планируете в другой стране (${N.c.name}): это второй переезд, его стоимость добавлена.`);
    if (moves.some((m) => m.r.confidence === "low")) warn.push("Часть данных — ориентир по опыту людей: перепроверьте по источникам.");
    const lvl = special.some((x) => x.c.level === "high") ? ["высокий", "hi"] : !special.some((x) => x.c.level === "mid") && warn.length + special.length <= 1 ? ["невысокий", "ok"] : ["средний", "mid"];
    return { warn, lvl };
  }
  return { $, esc, lead, planRisk, tabs, riskNotes, riskChips, riskBlock, LEVEL, army, companions, CHANNEL, COMPANIONS, REBUILD, plan, eur, date, data, country, countryLink, flag, evaluate, canLand, byLand, card, facts, proof, TYPE, LANG, board, gloss, STATUS };
})();
