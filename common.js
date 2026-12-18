"use strict";
// Общее для всех страниц: шапка, подвал, тема, данные, карточки путей.
window.T = (() => {
  const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const MONTHS_PER_LEVEL = 4; // грубая оценка при интенсивных занятиях
  const LANG = {
    ru: "русский", en: "английский", es: "испанский", de: "немецкий",
    tr: "турецкий", sr: "сербский", ko: "корейский", local: "язык страны",
  };
  const TYPE = { live: "жить без визы", study: "учёба", scholarship: "стипендия", volunteer: "волонтёрство", work: "работа" };
  const VISA = { open: ["визы дают", "ok"], restricted: ["виза с условиями", "warn"], unknown: ["визу проверить", "warn"], closed: ["закрыто", "warn"] };
  const STATUS = { open: "открыто", restricted: "с условиями", unknown: "проверить", closed: "закрыто" };
  const CONF = { high: "проверено по официальным источникам", medium: "частично проверено", low: "ориентир, нужна проверка" };
  const PAGES = [
    ["index", "./", "Подбор"],
    ["countries", "strany.html", "Страны"],
    ["calc", "raschet.html", "Расчёт"],
    ["urgent", "srochno.html", "Срочно"],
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
      <a class="logo" href="./" aria-label="Трамплин, на главную">${logo}</a>
      <nav>${PAGES.map(([id, href, name]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>
      <button id="theme" class="theme" type="button" aria-label="Переключить тему">
        <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>
        <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
      </button>`;
    const FOOT_NAV = [["./", "Подбор путей"], ["strany.html", "Все страны"], ["raschet.html", "Калькулятор переезда"], ["srochno.html", "Уехать срочно"], ["zhilyo.html", "Где жить дёшево"], ["sravnit.html", "Сравнить страны"], ["istochniki.html", "Источники"], ["o-proekte.html", "О проекте"]];
    $("foot").innerHTML = `
      <div class="f-cols">
        <div><a class="logo" href="./">${logo}</a>
          <p>Некоммерческий справочник. Собираем проверенные пути переезда для тех, кому помочь некому.</p></div>
        <nav class="f-nav" aria-label="Разделы"><h3>Разделы</h3>${FOOT_NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
        <div><h3>Важно</h3><p>Это информация, а не консультация и не гарантия визы. Правила меняются: сверяйтесь с источниками у каждого пути.</p></div>
        <div><h3>Приватность</h3><p>Без cookies, аналитики и внешних запросов. Сайт помнит только выбранную тему, а копию страниц хранит для работы без интернета.</p>
          <p>Данные проверены <span id="updated">…</span></p></div>
      </div>
      <div class="f-sub">
        <span>2026 · Трамплин · некоммерческий справочник</span>
        <a href="https://github.com/tramplin-ru/tramplin/issues/new" rel="noopener noreferrer" target="_blank">Сообщить об ошибке или предложить путь</a>
      </div>`;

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
      GLOSS = cache.glossary || {};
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
    const EDU = { school: 0, college: 0, uni: 1, bachelor: 2 };
    if (r.edu && (EDU[p.edu] ?? 0) < EDU[r.edu]) out.push({ months: 12, text: r.eduNote });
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
  function card(d, e) {
    const { r, g = [] } = e;
    const lang = r.languages.map((l) => lvl(l.level) <= 0 ? `${LANG[l.lang]} (учат на месте)` : `${LANG[l.lang]} ${l.level}`).join(", ");
    const hard = g.filter((x) => !x.fatal);
    const c = country(d, r.cc);
    const src = r.sources.length
      ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(", ")
      : "пока не добавлены";
    const status = "ready" in e
      ? `<span class="st ${e.ready ? "go" : e.months > 12 ? "far" : "wait"}">${sticker(e)}</span>`
      : `<span class="st plain">~${eur(r.startEUR)}<small>нужно на старт</small></span>`;
    return `
    <details class="row">
      <summary>
        <span class="r-c">${flag(r.cc)}<span>${c ? esc(c.name) : ""}</span></span>
        <span class="r-t"><b>${esc(r.title)}</b><small><span class="win">${r.type === "live" ? "" : "приём: "}${esc(r.window)}</span>${r.difficulty ? `<span class="diff ${r.difficulty}">${DIFF[r.difficulty]}</span>` : ""} ${esc(TYPE[r.type] || r.type)} · на старт ~${eur(r.startEUR)} (дорога, первые взносы и месяцы) · ${esc(lang)}</small></span>
        ${status}
      </summary>
      <div class="r-body">
        ${hard.length ? `<p class="gap"><b>Не хватает:</b> ${hard.map((x) => esc(x.text.charAt(0).toLowerCase() + x.text.slice(1))).join("; ")}</p>` : ""}
        ${r.selection ? `<p><b>Что смотрят при отборе.</b> ${gloss(esc(r.selection))}</p>` : ""}
        <ul>${r.facts.map((f) => `<li>${gloss(esc(f))}</li>`).join("")}</ul>
        <p><b>Виза.</b> ${gloss(esc(r.visaNote))}</p>
        <p><b>Сроки.</b> ${esc(r.deadlines)}</p>
        <p><b>Что сделать:</b> ${gloss(r.steps.map(esc).join(" → "))}</p>
        <p class="small">Источники: ${src}. Проверено ${esc(date(r.checked))}, ${esc(CONF[r.confidence] || "")}. ${c ? `<a href="strana.html?c=${esc(r.cc)}">Всё про страну ${esc(c.name)}</a>` : ""}</p>
      </div>
    </details>`;
  }

  chrome();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  return { $, esc, eur, date, data, country, countryLink, flag, evaluate, card, gloss, STATUS };
})();
