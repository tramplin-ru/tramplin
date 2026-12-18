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
  return {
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
  return DATA.routes.map((r) => {
    const g = gaps(r, p);
    const hard = g.filter((x) => !x.soft);
    const fatal = g.some((x) => x.fatal);
    const months = hard.length ? Math.max(...hard.map((x) => x.months ?? 0)) : 0;
    return { r, g, fatal, months, ready: !fatal && hard.length === 0 };
  });
}

function card(e) {
  const { r, g } = e;
  const [visaText, visaCls] = VISA_BADGE[r.visa] || VISA_BADGE.unknown;
  const langs = r.languages.map((l) => `${LANG_NAMES[l.lang]} ${lvl(l.level) <= 0 ? "(учат на месте)" : l.level}`).join(", ");
  const gapList = g.length
    ? `<ul class="gaps">${g.map((x) => `<li class="${x.soft ? "soft" : ""}">${esc(x.text)}</li>`).join("")}</ul>`
    : "";
  const src = r.sources.length
    ? `<p class="src">Источники: ${r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(" · ")}</p>`
    : `<p class="src">Источник ещё не добавлен.</p>`;
  return `
  <article class="card">
    <h3>${esc(r.flag)} ${esc(r.title)}</h3>
    <p class="tags">
      <span class="tag">${esc(r.country)}</span>
      <span class="tag">${esc(TYPE_NAMES[r.type] || r.type)}</span>
      <span class="tag ${visaCls}">${visaText}</span>
    </p>
    <p><b>Язык:</b> ${esc(langs)} · <b>На старт:</b> ~${eur(r.startEUR)} · <b>Жизнь:</b> ${r.monthlyEUR ? "~" + eur(r.monthlyEUR) + "/мес." : "покрывается"}</p>
    ${gapList}
    <details>
      <summary>Подробнее</summary>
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

  let html = "";
  html += `<h2>Доступно сейчас <small>${ready.length}</small></h2>`;
  html += ready.length
    ? ready.map(card).join("")
    : `<p class="empty">Прямо сейчас ни один путь не сходится полностью — но ниже видно, чего не хватает и сколько это займёт.</p>`;
  if (later.length) {
    html += `<h2>Откроется, если… <small>${later.length}</small></h2>`;
    html += `<p class="hint">Отсортировано по тому, что ближе. Месяцы — грубая оценка.</p>`;
    html += later.map(card).join("");
  }
  if (out.length) {
    html += `<details class="out"><summary>Не подходит по возрасту (${out.length})</summary>${out.map(card).join("")}</details>`;
  }
  $("results").innerHTML = html;
}

async function init() {
  const res = await fetch("data/routes.json", { cache: "no-store" });
  DATA = await res.json();
  $("updated").textContent = DATA.meta.updated;
  $("closed").innerHTML = DATA.closed.map((c) => `<li>${esc(c.flag)} <b>${esc(c.country)}</b> — ${esc(c.why)}</li>`).join("");
  $("form").addEventListener("input", render);
  render();
}

init().catch((err) => {
  $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
  console.error(err);
});
