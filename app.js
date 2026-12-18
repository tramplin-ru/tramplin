"use strict";
// Страница подбора.
{
  const { $, data, evaluate, card } = window.T;

  function readProfile() {
    const langs = { en: document.querySelector("input[name=en]:checked").value };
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

  function render(d) {
    const p = readProfile();
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
    const all = d.routes.filter((r) => p.types.includes(r.type) && (!p.onlyEnRu || enRu(r))).map((r) => evaluate(r, p));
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
      ${list.length ? `<div class="cards">${list.map((e) => card(d, e)).join("")}</div>` : `<p class="empty">Здесь пока пусто. Смотрите ниже, чего не хватает до остальных путей.</p>`}`;
    $("results").innerHTML =
      group("g-now", "Можно прямо сейчас", "всё сходится", ready) +
      group("g-soon", "Откроются за год", "если подкопить или подтянуть язык", soon) +
      group("g-far", "На горизонте", "1–3 года подготовки", far) +
      (out.length ? `<details class="out"><summary>Не подходят по возрасту (${out.length})</summary><div class="cards">${out.map((e) => card(d, e)).join("")}</div></details>` : "");
  }

  data().then((d) => {
    $("form").addEventListener("input", () => render(d));
    $("form").addEventListener("change", () => render(d));
    render(d);
  }).catch((err) => {
    $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
    console.error(err);
  });
}
