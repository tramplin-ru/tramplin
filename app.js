"use strict";
{
  const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const MONTHS_PER_LEVEL = 4; // грубая оценка при интенсивных занятиях
  const LANG = {
    ru: "русский", en: "английский", es: "испанский", de: "немецкий",
    tr: "турецкий", sr: "сербский", ko: "корейский", local: "язык страны",
  };
  const TYPE = { study: "учёба", scholarship: "стипендия", volunteer: "волонтёрство", work: "работа" };
  const VISA = {
    open: ["визы дают", "ok"],
    restricted: ["виза с условиями", "warn"],
    unknown: ["визу проверить", "warn"],
  };
  const CONF = { high: "проверено по официальным источникам", medium: "частично проверено", low: "ориентир, нужна проверка" };

  let DATA = null;
  const $ = (id) => document.getElementById(id);
  const lvl = (l) => LEVELS.indexOf(l);
  const eur = (n) => Math.round(n).toLocaleString("ru-RU") + " €";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const months = (n) => {
    const m = n % 10, h = n % 100;
    const w = m === 1 && h !== 11 ? "месяц" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "месяца" : "месяцев";
    return `${n} ${w}`;
  };

  // ---------- Тема ----------
  const media = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const t = document.documentElement.dataset.theme;
    const dark = t ? t === "dark" : media.matches;
    document.documentElement.classList.toggle("is-dark", dark);
    $("theme").setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
  }
  $("theme").addEventListener("click", () => {
    const next = document.documentElement.classList.contains("is-dark") ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    applyTheme();
  });
  media.addEventListener("change", applyTheme);
  applyTheme();

  // ---------- Подбор ----------
  function readProfile() {
    const langs = { en: document.querySelector('input[name=en]:checked').value };
    for (const i of document.querySelectorAll(".langs input:checked")) langs[i.value] = i.value === "ru" ? "C2" : "B2";
    return {
      types: [...document.querySelectorAll(".types input:checked")].map((i) => i.value),
      onlyEnRu: $("onlyEnRu").checked,
      age: Number($("age").value) || 0,
      savings: Number($("savings").value) || 0,
      save: Number($("save").value) || 0,
      income: Number($("income").value) || 0,
      langs,
    };
  }

  // Чего не хватает человеку до пути. pct — насколько он уже близко (для полоски).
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
        out.push({ months: m, pct: have / need, text: `${LANG[req.lang][0].toUpperCase() + LANG[req.lang].slice(1)} до ${req.level}: около ${months(m)}` });
      }
    }

    const gap = r.startEUR - p.savings;
    if (gap > 0) {
      const m = p.save > 0 ? Math.ceil(gap / p.save) : Infinity;
      out.push({
        months: m, pct: p.savings / r.startEUR,
        text: `Ещё ${eur(gap)} на старт` + (isFinite(m) ? `: ${months(m)} накоплений` : ""),
      });
    }
    if (r.monthlyEUR > p.income) {
      out.push({ soft: true, text: `На жизнь нужно ~${eur(r.monthlyEUR)} в месяц, у вас ${eur(p.income)}` });
    }
    return out;
  }

  function evaluate(p) {
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
    return DATA.routes
      .filter((r) => p.types.includes(r.type) && (!p.onlyEnRu || enRu(r)))
      .map((r) => {
        const g = gaps(r, p);
        const hard = g.filter((x) => !x.soft);
        const fatal = g.some((x) => x.fatal);
        const m = hard.length ? Math.max(...hard.map((x) => x.months ?? 0)) : 0;
        return { r, g, fatal, months: m, ready: !fatal && !hard.length };
      });
  }

  function sticker(e) {
    if (e.ready) return "Можно сейчас";
    if (!isFinite(e.months)) return "Нужны накопления";
    if (e.months <= 12) return `Через ${months(e.months)}`;
    return `Через ~${String(Math.round(e.months / 6) / 2).replace(".", ",")} г.`;
  }

  function card(e) {
    const { r, g } = e;
    const [visaText, visaCls] = VISA[r.visa] || VISA.unknown;
    const langs = r.languages.map((l) => lvl(l.level) <= 0 ? `${LANG[l.lang]}, учат на месте` : `${LANG[l.lang]} ${l.level}`).join(", ");
    const need = g.length ? `<ul class="need">${g.map((x) => `
      <li class="${x.soft ? "soft" : ""}">${esc(x.text)}${x.pct !== undefined ? `<div class="meter"><i style="width:${Math.round(Math.min(x.pct, 1) * 100)}%"></i></div>` : ""}</li>`).join("")}</ul>` : "";
    const src = r.sources.length
      ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(", ")
      : "пока не добавлены";
    return `
    <article class="card ${e.ready ? "ready" : e.months > 12 ? "far" : ""}">
      <div class="head">
        <p class="where">${esc(r.country)} · ${esc(TYPE[r.type] || r.type)}<span class="visa ${visaCls}">${visaText}</span></p>
        <span class="sticker">${sticker(e)}</span>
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
        <p class="small">Проверено ${esc(r.checked.split("-").reverse().join("."))}, ${esc(CONF[r.confidence] || "")}</p>
      </details>
    </article>`;
  }

  function render() {
    const p = readProfile();
    const all = evaluate(p);
    const ready = all.filter((e) => e.ready).sort((a, b) => a.r.startEUR - b.r.startEUR);
    const later = all.filter((e) => !e.ready && !e.fatal).sort((a, b) => a.months - b.months);
    const soon = later.filter((e) => e.months <= 12);
    const far = later.filter((e) => e.months > 12);
    const out = all.filter((e) => e.fatal);

    $("summary").innerHTML = `
      <a class="now" href="#g-now"><b>${ready.length}</b>можно сейчас</a>
      <a class="year" href="#g-soon"><b>${soon.length}</b>откроются за год</a>
      <a href="#g-far"><b>${far.length}</b>на горизонте 1–3 лет</a>`;

    if (!all.length) {
      $("results").innerHTML = `<p class="empty">Отметьте хотя бы что-то в «Рассматриваю», и мы покажем пути.</p>`;
      return;
    }
    const group = (id, title, hint, list) => `
      <h3 class="group" id="${id}">${title} <small>${hint}</small></h3>
      ${list.length ? `<div class="cards">${list.map(card).join("")}</div>` : `<p class="empty">Здесь пока пусто. Смотрите ниже, чего не хватает до остальных путей.</p>`}`;
    $("results").innerHTML =
      group("g-now", "Можно прямо сейчас", "всё сходится", ready) +
      group("g-soon", "Откроются за год", "если подкопить или подтянуть язык", soon) +
      group("g-far", "На горизонте", "1–3 года подготовки", far) +
      (out.length ? `<details class="out"><summary>Не подходят по возрасту (${out.length})</summary><div class="cards">${out.map(card).join("")}</div></details>` : "");
  }

  async function init() {
    const res = await fetch("data/routes.json", { cache: "no-store" });
    DATA = await res.json();
    $("updated").textContent = DATA.meta.updated.split("-").reverse().join(".");
    $("closed-list").innerHTML = DATA.closed.map((c) => `<li><b>${esc(c.country)}</b>${esc(c.why)}</li>`).join("");
    $("housing").innerHTML = (DATA.housing || []).map((h) => `
      <article class="card home">
        <span class="sticker">${esc(h.price)}</span>
        <p class="where">${esc(h.who)}</p>
        <h3>${esc(h.title)}</h3>
        <div class="pc">
          <div><b>Плюсы</b><ul>${h.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div><b>Минусы</b><ul>${h.cons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        </div>
        <details>
          <summary>Где искать и на что смотреть</summary>
          <ul>${h.examples.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <p><b>Риски:</b> ${esc(h.risk)}</p>
        </details>
      </article>`).join("");
    $("form").addEventListener("input", render);
    $("form").addEventListener("change", render);
    render();
  }

  init().catch((err) => {
    $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
    console.error(err);
  });
}
