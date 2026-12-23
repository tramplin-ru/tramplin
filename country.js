"use strict";
{
  const { $, esc, data, card, country, flag, gloss, STATUS } = window.T;
  data().then((d) => {
    const cc = new URLSearchParams(location.search).get("c");
    const c = country(d, cc);
    if (!c) {
      $("country").innerHTML = d.countries.length ? `<header class="ph"><p class="crumbs"><a href="strany.html">← Все страны</a></p><h1>Страна не найдена</h1><p class="intro">Такой страны в базе нет.</p></header>` : T.REBUILD;
      return;
    }
    document.title = `${c.name} — Трамплин`;
    const routes = d.routes.filter((r) => r.cc === c.cc);
    $("country").innerHTML = `
      <header class="ph"><p class="crumbs"><a href="strany.html">← Все страны</a></p><div class="country-head ${esc(c.status)}">
        ${flag(c.cc, "big-fl")}
        <div>
          <h1>${esc(c.name)}</h1>
          <p class="intro">${esc(c.about)}</p>
        </div>
      </div></header>
      <div class="sheet">
      ${c.photo ? `<figure class="c-photo"><img src="${esc(c.photo.src)}" alt="${esc(c.name)}" width="1200" height="545" loading="lazy"><figcaption>Фото: <a href="${esc(c.photo.page)}" rel="noopener noreferrer" target="_blank">${esc(c.photo.author)}</a>, <a href="${esc(c.photo.licenseUrl)}" rel="noopener noreferrer" target="_blank">${esc(c.photo.license)}</a>, Wikimedia Commons, кадрировано</figcaption></figure>` : ""}
      <dl class="kv">
        <div><dt>Въезд для граждан РФ</dt><dd>${esc(c.entry)}</dd></div>
        <div><dt>Статус</dt><dd class="st ${esc(c.status)}">${STATUS[c.status]}</dd></div>
        ${c.livingEUR || c.living ? `<div><dt>Жизнь</dt><dd>${c.livingEUR ? "~" + c.livingEUR.toLocaleString("ru-RU") + " € в месяц" : esc(c.living)}</dd></div>` : ""}
        ${c.rentEUR ? `<div><dt>Аренда комнаты</dt><dd>от ${c.rentEUR.toLocaleString("ru-RU")} €</dd></div>` : ""}
        ${c.flightHours ? `<div><dt>Дорога из Москвы</dt><dd>~${c.flightHours} ч${c.flightHours > 6 ? ", с пересадками" : ""}</dd></div>` : ""}
        ${c.groundEUR ? `<div><dt>По земле, без самолёта</dt><dd>от ~${c.groundEUR} €</dd></div>` : ""}
        ${routes.length ? `<div><dt>Путей в базе</dt><dd>${routes.length}</dd></div>` : ""}
      </dl>
      ${c.groundNote ? `<p class="note-line"><b>Без самолёта.</b> ${esc(c.groundNote.charAt(0).toUpperCase() + c.groundNote.slice(1))}.</p>` : ""}
      ${c.workNote ? `<p class="note-line"><b>Работа.</b> ${esc(c.workNote)}</p>` : ""}
      ${window.T.army(d, c.cc) && c.status === "open" ? (({ word, cls, text }) => `<p class="note-line"><b>Призывнику: <span class="risk ${cls}">${word}</span>.</b> ${esc(text)} <a href="bezopasnost.html#riski">Подробнее о рисках</a></p>`)(window.T.army(d, c.cc)) : ""}
      ${c.pitfalls ? `<h2>Подводные камни</h2><ul class="pits">${c.pitfalls.map((x) => `<li>${gloss(esc(x))}</li>`).join("")}</ul>` : ""}
      ${c.except ? `<h2>Кого всё-таки пускают</h2><ul class="pits ok">${c.except.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="small">Правила могут поменяться в любой момент. Перед поездкой проверьте на официальном сайте страны.</p>` : ""}
      ${c.sources ? `<h2>Источники</h2><ul class="src">${c.sources.map((x) => `<li><a href="${esc(x.url)}" rel="noopener noreferrer" target="_blank">${esc(x.title)}</a></li>`).join("")}</ul>` : ""}
      ${c.status === "closed" ? "" : `<h2>Пути переезда</h2>
      ${routes.length ? `<div class="board solo">${routes.map((r) => card(d, { r })).join("")}</div>` : `<p class="empty">Путей пока нет.</p>`}
      <h2>Где жить</h2>
      ${c.housing.length ? `<div class="list">${c.housing.map((h) => `
        <div class="li"><b>${esc(h.title)}</b><span class="price">${esc(h.price)}</span><p>${esc(h.how)}</p></div>`).join("")}</div>` : `<p class="empty">Пока не собрали. Общие способы — на странице <a href="zhilyo.html">«Где жить»</a>.</p>`}`}
      ${c.firstWeek ? `<h2>Первая неделя на месте</h2><ul class="tips">${c.firstWeek.map((x) => `<li>${T.lead(x)}</li>`).join("")}</ul><p class="small">Условия меняются, проверяйте на месте.</p>` : ""}
      ${c.chats.length ? `<h2>Чаты и сообщества</h2>
      <div class="list">${c.chats.map((x) => `
        <a class="li chat" href="${esc(x.url)}" rel="noopener noreferrer" target="_blank"><b>${esc(x.title)}</b><span class="price">Telegram →</span><p>${esc(x.note)}</p></a>`).join("")}</div>
        <p class="small">${esc(d.meta.chatsNote)}</p>` : ""}
      ${c.status !== "closed" ? `<h2>Попутчики</h2>${T.companions(`Если едете в страну «${c.name}» впервые, не обязательно одному.`)}` : ""}
      ${c.flightEUR ? `<div class="sit-grid auto c-next">
        <a class="sit-c" href="raschet.html?c=${esc(c.cc)}"><svg class="sit-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/><path d="M6 6l9-3 1.5 3"/></svg><b>Посчитать переезд</b><span>Дорога, жильё и первые месяцы в стране «${esc(c.name)}»</span></a>
        <a class="sit-c" href="sravnit.html?c=am,ge,${esc(c.cc)}"><svg class="sit-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M6 20h12M5 8h14M5 8l-2.5 5h5zM19 8l-2.5 5h5z"/></svg><b>Сравнить с другими</b><span>Цены, въезд и пути рядом</span></a>
        <a class="sit-c" href="zhilyo.html"><svg class="sit-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg><b>Где жить дёшево</b><span>Обмен трудом, хостелы, комнаты</span></a>
      </div>` : ""}
      <p class="small">Подобрать пути под свои деньги и языки можно на странице <a href="podbor.html">подбора</a>. Знаете полезный чат или сайт для этой страны? <a href="https://github.com/tramplin-ru/tramplin/issues" rel="noopener noreferrer" target="_blank">Пришлите нам</a>.</p></div>`;
    // Ряд фактов без дыр: первая ячейка забирает лишние колонки
    const kv = document.querySelector(".kv");
    kv.style.setProperty("--first", 4 - ((kv.children.length - 1) % 4));
  });
}
