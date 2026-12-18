"use strict";
// Общее для всех страниц: шапка, подвал, тема, данные, карточки путей.
window.T = (() => {
  const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const MONTHS_PER_LEVEL = 4; // грубая оценка при интенсивных занятиях
  const LANG = {
    ru: "русский", en: "английский", es: "испанский", de: "немецкий",
    tr: "турецкий", sr: "сербский", ko: "корейский", local: "язык страны",
  };
  const TYPE = { study: "учёба", scholarship: "стипендия", volunteer: "волонтёрство", work: "работа" };
  const VISA = { open: ["визы дают", "ok"], restricted: ["виза с условиями", "warn"], unknown: ["визу проверить", "warn"], closed: ["закрыто", "warn"] };
  const STATUS = { open: "открыто", restricted: "с условиями", unknown: "проверить", closed: "закрыто" };
  const CONF = { high: "проверено по официальным источникам", medium: "частично проверено", low: "ориентир, нужна проверка" };
  const PAGES = [
    ["index", "index.html", "Подбор"],
    ["countries", "strany.html", "Страны"],
    ["housing", "zhilyo.html", "Где жить"],
    ["about", "o-proekte.html", "О проекте"],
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
  function chrome() {
    const page = document.body.dataset.page;
    $("bar").innerHTML = `
      <a class="logo" href="index.html" aria-label="Трамплин, на главную">${logo}</a>
      <nav>${PAGES.map(([id, href, name]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>
      <button id="theme" class="theme" type="button" aria-label="Переключить тему">
        <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>
        <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
      </button>`;
    $("foot").innerHTML = `
      <div><a class="logo" href="index.html">${logo}</a>
        <p>Некоммерческий проект. Собираем проверенные пути переезда для тех, кому помочь некому.</p></div>
      <div><h3>Важно</h3><p>Это информация, а не консультация и не гарантия визы. Правила меняются: сверяйтесь с источниками.</p></div>
      <div><h3>Приватность</h3><p>Без cookies, аналитики и внешних запросов. Сайт помнит только выбранную тему.</p>
        <p class="small">Данные проверены <span id="updated">…</span></p></div>`;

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

  let cache = null;
  async function data() {
    if (!cache) {
      const res = await fetch("data/routes.json", { cache: "no-store" });
      cache = await res.json();
      $("updated").textContent = date(cache.meta.updated);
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
    const gap = r.startEUR - p.savings;
    if (gap > 0) {
      const m = p.save > 0 ? Math.ceil(gap / p.save) : Infinity;
      out.push({ months: m, pct: p.savings / r.startEUR, text: `Ещё ${eur(gap)} на старт` + (isFinite(m) ? `: ${months(m)} накоплений` : "") });
    }
    if (r.monthlyEUR > p.income) out.push({ soft: true, text: `На жизнь нужно ~${eur(r.monthlyEUR)} в месяц, у вас ${eur(p.income)}` });
    return out;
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

  // e: результат evaluate или { r } без расчёта (на странице страны)
  function card(d, e) {
    const { r, g = [] } = e;
    const [visaText, visaCls] = VISA[r.visa] || VISA.unknown;
    const langs = r.languages.map((l) => lvl(l.level) <= 0 ? `${LANG[l.lang]}, учат на месте` : `${LANG[l.lang]} ${l.level}`).join(", ");
    const need = g.length ? `<ul class="need">${g.map((x) => `
      <li class="${x.soft ? "soft" : ""}">${esc(x.text)}${x.pct !== undefined ? `<div class="meter"><i style="width:${Math.round(Math.min(x.pct, 1) * 100)}%"></i></div>` : ""}</li>`).join("")}</ul>` : "";
    const src = r.sources.length
      ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(", ")
      : "пока не добавлены";
    const cls = "ready" in e ? (e.ready ? "ready" : e.months > 12 ? "far" : "") : "";
    return `
    <article class="card ${cls}">
      <div class="head">
        <p class="where">${countryLink(d, r.cc)} · ${esc(TYPE[r.type] || r.type)}<span class="visa ${visaCls}">${visaText}</span></p>
        ${"ready" in e ? `<span class="sticker">${sticker(e)}</span>` : ""}
      </div>
      <h3>${esc(r.title)}</h3>
      <dl class="facts">
        <div><dt>Язык</dt><dd>${esc(langs)}</dd></div>
        <div><dt>На старт</dt><dd>~${eur(r.startEUR)}</dd></div>
        <div><dt>Жизнь</dt><dd>${r.monthlyEUR ? "~" + eur(r.monthlyEUR) + "/мес." : "покрывается"}</dd></div>
      </dl>
      ${need}
      <details>
        <summary>Шаги, сроки и источники</summary>
        <p>${esc(r.visaNote)}</p>
        <ul>${r.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <p><b>Сроки.</b> ${esc(r.deadlines)}</p>
        <ol>${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <p class="src"><b>Источники:</b> ${src}</p>
        <p class="small">Проверено ${esc(date(r.checked))}, ${esc(CONF[r.confidence] || "")}</p>
      </details>
    </article>`;
  }

  chrome();
  return { $, esc, eur, date, data, country, countryLink, flag, evaluate, card, STATUS };
})();
