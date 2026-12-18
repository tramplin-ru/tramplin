"use strict";

const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
const MONTHS_PER_LEVEL = 4; // грубая оценка при интенсивных занятиях
const LANG_NAMES = {
  ru: "русский", en: "английский", es: "испанский", de: "немецкий",
  tr: "турецкий", sr: "сербский", ko: "корейский", local: "язык страны",
};
const TYPE_NAMES = { study: "учёба", scholarship: "стипендия", volunteer: "волонтёрство", work: "работа" };
const VISA_BADGE = {
  open: ["виза: открыто", "ok"],
  restricted: ["виза: с условиями", "warn"],
  unknown: ["виза: проверить", "warn"],
};
const CONF_NAMES = { high: "проверено по официальным источникам", medium: "частично проверено", low: "ориентир, нужна проверка" };

let DATA = null;

const $ = (id) => document.getElementById(id);
const lvl = (l) => LEVELS.indexOf(l);
const eur = (n) => Math.round(n).toLocaleString("ru-RU") + " €";

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function readProfile() {
  const other = [...document.querySelectorAll(".langs input:checked")].map((i) => i.value);
  const langs = { en: $("en").value };
  if ($("ru").checked) langs.ru = "C2";
  for (const l of other) langs[l] = "B2";
  const types = [...document.querySelectorAll(".types input:checked")].map((i) => i.value);
  return {
    types,
    onlyEnRu: $("onlyEnRu").checked,
    age: Number($("age").value) || 0,
    savings: Number($("savings").value) || 0,
    save: Number($("save").value) || 0,
    income: Number($("income").value) || 0,
    langs,
  };
}

// Возвращает список «разрывов» между человеком и путём.
function gaps(route, p) {
  const out = [];
  const [minAge, maxAge] = route.age;
  if (p.age > maxAge) out.push({ kind: "age", fatal: true, text: `только до ${maxAge + 1} лет` });
  if (p.age < minAge) out.push({ kind: "age", months: (minAge - p.age) * 12, text: `с ${minAge} лет` });

  for (const req of route.languages) {
    const need = lvl(req.level);
    if (need <= 0) continue; // язык учат на месте
    const have = req.lang === "local" ? 0 : lvl(p.langs[req.lang] || "A0");
    if (have < need) {
      const steps = need - Math.max(have, 0);
      out.push({
        kind: "lang", months: steps * MONTHS_PER_LEVEL,
        text: `${LANG_NAMES[req.lang]} до ${req.level} (~${steps * MONTHS_PER_LEVEL} мес.)`,
      });
    }
  }

  const moneyGap = route.startEUR - p.savings;
  if (moneyGap > 0) {
    const months = p.save > 0 ? Math.ceil(moneyGap / p.save) : Infinity;
    out.push({
      kind: "money", months,
      text: `+${eur(moneyGap)} на старт` + (isFinite(months) ? ` (~${months} мес. накоплений)` : ""),
    });
  }

  if (route.monthlyEUR > p.income) {
    out.push({ kind: "income", soft: true, text: `на жизнь нужно ~${eur(route.monthlyEUR)}/мес., у вас ${eur(p.income)}` });
  }
  return out;
}

function evaluate(p) {
  const teachLang = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
  return DATA.routes
    .filter((r) => p.types.includes(r.type))
    .filter((r) => !p.onlyEnRu || teachLang(r))
    .map((r) => {
    const g = gaps(r, p);
    const hard = g.filter((x) => !x.soft);
    const fatal = g.some((x) => x.fatal);
    const months = hard.length ? Math.max(...hard.map((x) => x.months ?? 0)) : 0;
    return { r, g, fatal, months, ready: !fatal && hard.length === 0 };
  });
}

function etaText(e) {
  if (e.ready) return "можно сейчас";
  if (!isFinite(e.months)) return "нужны накопления";
  if (e.months <= 12) return `через ~${e.months} мес.`;
  const y = Math.round(e.months / 12 * 10) / 10;
  return `через ~${String(y).replace(".", ",")} г.`;
}

function card(e) {
  const { r, g } = e;
  const [visaText, visaCls] = VISA_BADGE[r.visa] || VISA_BADGE.unknown;
  const langs = r.languages.map((l) => `${LANG_NAMES[l.lang]} ${lvl(l.level) <= 0 ? "(учат на месте)" : l.level}`).join(", ");
  const cls = e.ready ? "ready" : e.months > 12 ? "far" : "";
  const gapList = g.length
    ? `<ul class="gaps">${g.map((x) => `<li class="${x.soft ? "soft" : ""}">${esc(x.text)}</li>`).join("")}</ul>`
    : "";
  const src = r.sources.length
    ? `<p class="src">Источники: ${r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(" · ")}</p>`
    : `<p class="src">Источник ещё не добавлен.</p>`;
  return `
  <article class="card ${cls}">
    <div class="card-head">
      <h3>${esc(r.flag)} ${esc(r.title)}</h3>
      <span class="eta">${etaText(e)}</span>
    </div>
    <p class="tags">
      <span class="tag">${esc(r.country)}</span>
      <span class="tag">${esc(TYPE_NAMES[r.type] || r.type)}</span>
      <span class="tag ${visaCls}">${visaText}</span>
    </p>
    <p class="facts-row">
      <span>Язык: <b>${esc(langs)}</b></span>
      <span>На старт: <b>~${eur(r.startEUR)}</b></span>
      <span>Жизнь: <b>${r.monthlyEUR ? "~" + eur(r.monthlyEUR) + "/мес." : "покрывается"}</b></span>
    </p>
    ${gapList}
    <details>
      <summary>Подробнее, шаги и источники</summary>
      <p class="visa">${esc(r.visaNote)}</p>
      <ul>${r.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <p><b>Сроки:</b> ${esc(r.deadlines)}</p>
      <p><b>Шаги:</b></p>
      <ol>${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      ${src}
      <p class="checked">Проверено: ${esc(r.checked)} · ${esc(CONF_NAMES[r.confidence] || "")}</p>
    </details>
  </article>`;
}

function render() {
  const p = readProfile();
  const all = evaluate(p);
  const ready = all.filter((e) => e.ready).sort((a, b) => a.r.startEUR - b.r.startEUR);
  const later = all.filter((e) => !e.ready && !e.fatal).sort((a, b) => a.months - b.months);
  const out = all.filter((e) => e.fatal);
  const inYear = later.filter((e) => e.months <= 12).length;

  $("summary").innerHTML = `
    <div class="now"><b>${ready.length}</b><span>пути доступны сейчас</span></div>
    <div class="year"><b>${inYear}</b><span>откроются в течение года</span></div>
    <div><b>${later.length - inYear}</b><span>на горизонте 1–3 лет</span></div>`;

  let html = "";
  if (!all.length) {
    html = `<p class="empty">Отметьте хотя бы один тип путей выше.</p>`;
  } else {
    html += `<h3 class="group-title">Доступно сейчас <small>${ready.length}</small></h3>`;
    html += ready.length
      ? ready.map(card).join("")
      : `<p class="empty">Прямо сейчас ни один путь не сходится полностью. Ниже видно, чего не хватает и сколько это займёт.</p>`;
    if (later.length) {
      html += `<h3 class="group-title">Откроется, если… <small>${later.length}</small></h3>`;
      html += later.map(card).join("");
    }
    if (out.length) {
      html += `<details class="out"><summary>Не подходит по возрасту (${out.length})</summary>${out.map(card).join("")}</details>`;
    }
  }
  $("results").innerHTML = html;
}

async function init() {
  const res = await fetch("data/routes.json", { cache: "no-store" });
  DATA = await res.json();
  const d = DATA.meta.updated.split("-").reverse().join(".");
  $("updated").textContent = d;
  $("stat-updated").textContent = d;
  $("stat-routes").textContent = DATA.routes.length;
  $("closed-list").innerHTML = DATA.closed.map((c) => `<li>${esc(c.flag)} <b>${esc(c.country)}</b> — ${esc(c.why)}</li>`).join("");
  $("form").addEventListener("input", render);
  render();
}

init().catch((err) => {
  $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
  console.error(err);
});
