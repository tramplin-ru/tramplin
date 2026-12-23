"use strict";
{
  const { $, esc, data, flag, date } = window.T;
  data().then((d) => {
    const ph = document.getElementById("photos");
    if (ph) ph.innerHTML = d.countries.filter((c) => c.photo).map((c) => `<li>${esc(c.name)}: «${esc(c.photo.title)}», автор <a href="${esc(c.photo.page)}" rel="noopener noreferrer" target="_blank">${esc(c.photo.author)}</a>, <a href="${esc(c.photo.licenseUrl)}" rel="noopener noreferrer" target="_blank">${esc(c.photo.license)}</a></li>`).join("");
    $("src").innerHTML = !d.routes.length ? T.REBUILD : d.countries.filter((c) => d.routes.some((r) => r.cc === c.cc)).map((c) => `
      <details class="src-c">
        <summary>${flag(c.cc)}${esc(c.name)}</summary>
        ${d.routes.filter((r) => r.cc === c.cc).map((r) => `
          <div class="li"><b>${esc(r.title)}</b><span class="price">проверено ${esc(date(r.checked))}</span>
            <p>${r.sources.length ? r.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.title)}</a>`).join(" · ") : "источники пока не добавлены"}</p></div>`).join("")}
      </details>`).join("");
    $("est").textContent = `Стоимость жизни, аренды, билетов, хостелов и документов в странах — наши грубые оценки, а не официальные данные. ${d.meta.rates || ""} Если знаете точнее — напишите нам.`;
  });
}
