"use strict";
// Страница подбора.
{
  const { $, data, evaluate, card } = window.T;

  function readProfile() {
    const langs = { en: $("en").value };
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

  let tab = "now";
  function render(d) {
    const p = readProfile();
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
    const all = d.routes.filter((r) => p.types.includes(r.type) && (!p.onlyEnRu || enRu(r))).map((r) => evaluate(r, p));
    const groups = {
      now: ["Можно сейчас", all.filter((e) => e.ready).sort((a, b) => a.r.startEUR - b.r.startEUR)],
      soon: ["Через год", all.filter((e) => !e.ready && !e.fatal && e.months <= 12).sort((a, b) => a.months - b.months)],
      far: ["Позже", all.filter((e) => !e.ready && !e.fatal && e.months > 12).sort((a, b) => a.months - b.months)],
    };
    $("tabs").innerHTML = Object.entries(groups).map(([id, [name, list]]) =>
      `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}">${name}<sup>${list.length}</sup></button>`).join("");
    const list = groups[tab][1];
    $("results").innerHTML = list.length
      ? `<div class="board">${list.map((e) => card(d, e)).join("")}</div>`
      : `<p class="empty">${tab === "now" ? "Прямо сейчас ничего не сходится полностью. Загляните во вкладку «Через год»: там видно, чего не хватает." : "Здесь пусто."}</p>`;
  }

  $("tabs").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-tab]");
    if (b) { tab = b.dataset.tab; render(cached); }
  });
  let cached = null;

  data().then((d) => {
    cached = d;
    $("form").addEventListener("input", () => render(d));
    $("form").addEventListener("change", () => render(d));
    render(d);
  }).catch((err) => {
    $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
    console.error(err);
  });
}
