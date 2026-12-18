"use strict";
{
  const { $, esc, data, flag, date } = window.T;
  data().then((d) => {
    $("src").innerHTML = !d.routes.length ? T.REBUILD : d.countries.filter((c) => d.routes.some((r) => r.cc === c.cc)).map((c) => `
      <section class="src-c">
        <h2>${flag(c.cc)}${esc(c.name)}</h2>
        ${d.routes.filter((r) => r.cc === c.cc).map((r) => `
          <div class="li"><b>${esc(r.title)}</b><span class="price">проверено ${esc(date(r.checked))}</span>
            <p>${r.sources.length ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(" · ") : "источники пока не добавлены"}</p></div>`).join("")}
      </section>`).join("");
    $("est").textContent = `Стоимость жизни, аренды, билетов, хостелов и документов в странах — наши грубые оценки, а не официальные данные. ${d.meta.rates || ""} Если знаете точнее — напишите нам.`;
  });
}
