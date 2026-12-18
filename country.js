"use strict";
{
  const { $, esc, data, card, country, flag, STATUS } = window.T;
  data().then((d) => {
    const cc = new URLSearchParams(location.search).get("c");
    const c = country(d, cc);
    if (!c) {
      $("country").innerHTML = `<p class="empty">Такой страны в базе нет. <a href="strany.html">Все страны</a></p>`;
      return;
    }
    document.title = `${c.name} — Трамплин`;
    const routes = d.routes.filter((r) => r.cc === c.cc);
    $("country").innerHTML = `
      <div class="country-head ${esc(c.status)}">
        ${flag(c.cc, "big-fl")}
        <div>
          <h1>${esc(c.name)}</h1>
          <p class="intro">${esc(c.about)}</p>
        </div>
      </div>
      <dl class="kv">
        <div><dt>Въезд для граждан РФ</dt><dd>${esc(c.entry)}</dd></div>
        <div><dt>Статус</dt><dd class="st ${esc(c.status)}">${STATUS[c.status]}</dd></div>
        <div><dt>Жизнь</dt><dd>${c.livingEUR ? "~" + c.livingEUR.toLocaleString("ru-RU") + " € в месяц" : esc(c.living)}</dd></div>
        <div><dt>Аренда комнаты</dt><dd>${c.rentEUR ? "от " + c.rentEUR.toLocaleString("ru-RU") + " €" : "—"}</dd></div>
        <div><dt>Путей в базе</dt><dd>${routes.length}</dd></div>
      </dl>
      <h2>Пути переезда</h2>
      ${routes.length ? `<div class="cards">${routes.map((r) => card(d, { r })).join("")}</div>` : `<p class="empty">Путей пока нет.</p>`}
      <h2>Где жить</h2>
      ${c.housing.length ? `<div class="cards">${c.housing.map((h) => `
        <article class="card home">
          <div class="head"><h3>${esc(h.title)}</h3><span class="sticker">${esc(h.price)}</span></div>
          <p>${esc(h.how)}</p>
        </article>`).join("")}</div>` : `<p class="empty">Пока не собрали. Общие способы — на странице <a href="zhilyo.html">«Где жить»</a>.</p>`}
      <p class="small">Подобрать пути под свои деньги и языки можно на странице <a href="index.html">подбора</a>.</p>`;
  });
}
