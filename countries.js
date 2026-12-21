"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  data().then((d) => {
    const routesOf = (cc) => d.routes.filter((r) => r.cc === cc);
    const shut = (c) => c.status === "closed" || (c.status === "restricted" && !routesOf(c.cc).length);
    const shutTile = (c) => `
        <a class="crow closed" href="strana.html?c=${esc(c.cc)}">
          <span class="c-n">${flag(c.cc)}${esc(c.name)}</span>
          <span class="c-e">${esc(c.entry)}</span>
        </a>`;
    const tile = (c) => {
      const n = routesOf(c.cc).length;
      const free = c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} ${plural(c.visaFreeDays, "день", "дня", "дней")} без визы` : "нужна виза";
      return `
        <a class="crow ${shut(c) ? "closed" : ""} ${esc(c.status)}" href="strana.html?c=${esc(c.cc)}">
          <span class="c-n">${flag(c.cc)}${esc(c.name)}</span>
          <span class="c-e">${shut(c) ? esc(c.entry) : `<b class="${c.visaFreeDays ? "ok" : ""}">${free}</b>${c.doc === "internal" ? "<small>по паспорту РФ</small>" : ""}`}</span>
          <span class="c-m">${c.livingEUR ? "~" + eur(c.livingEUR) : c.status === "closed" ? "" : esc(c.living)}</span>
          <span class="c-m">${c.rentEUR ? "от " + eur(c.rentEUR) : ""}</span>
          <span class="c-r">${n || "—"}</span>
        </a>`;
    };
    const card = (c) => {
      const n = routesOf(c.cc).length;
      const free = c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} ${plural(c.visaFreeDays, "день", "дня", "дней")} без визы` : "нужна виза";
      return `
        <a class="ccard ${esc(c.status)}" href="strana.html?c=${esc(c.cc)}">
          ${c.photo ? `<img src="${esc(c.photo.small)}" alt="" width="480" height="218" loading="lazy">` : `<span class="ccard-ph"></span>`}
          <span class="ccard-b">
            <span class="ccard-n">${flag(c.cc)}${esc(c.name)}</span>
            <b class="${c.visaFreeDays ? "ok" : ""}">${free}${c.doc === "internal" ? " · по паспорту РФ" : ""}</b>
            <span class="ccard-m"><span>жизнь ~${eur(c.livingEUR)}</span><span>комната от ${eur(c.rentEUR)}</span><span>${n} ${plural(n, "путь", "пути", "путей")}</span></span>
          </span>
        </a>`;
    };
    const head = `<div class="crow th" aria-hidden="true"><span>Страна</span><span>Въезд для граждан РФ</span><span>Жизнь в месяц</span><span>Комната</span><span>Путей</span></div>`;

    const draw = () => {
      const on = new Set([...document.querySelectorAll("#cf input:checked")].map((i) => i.value));
      const sort = $("sort").value;
      const list = d.countries.filter((c) => !shut(c)).filter((c) =>
        (!on.has("noblock") || routesOf(c.cc).some((r) => r.noBlock)) &&
        (!on.has("visafree") || c.visaFreeDays) &&
        (!on.has("internal") || c.doc === "internal") &&
        (!on.has("cheap") || (c.livingEUR && c.livingEUR <= 700)) &&
        (!on.has("easy") || routesOf(c.cc).some((r) => r.difficulty === "easy")) &&
        (!on.has("ru") || routesOf(c.cc).some((r) => r.languages.some((l) => l.lang === "ru"))) &&
        (!on.has("free") || routesOf(c.cc).some((r) => r.type === "scholarship"))
      ).sort((a, b) =>
        sort === "cheap" ? (a.livingEUR ?? 1e9) - (b.livingEUR ?? 1e9)
        : sort === "free" ? b.visaFreeDays - a.visaFreeDays
        : sort === "name" ? a.name.localeCompare(b.name, "ru")
        : routesOf(b.cc).length - routesOf(a.cc).length);
      $("countries").innerHTML = !d.countries.length ? T.REBUILD : list.length ? `<div class="ccards">${list.map(card).join("")}</div>`
        : `<p class="empty">Таких стран нет. Снимите одну из кнопок выше.</p>`;
    };
    $("closed").innerHTML = d.countries.filter(shut).map(shutTile).join("");
    $("refusals").innerHTML = d.visaRefusals.map((x) => `<li>${esc(x)}</li>`).join("");
    $("cf").addEventListener("change", draw);
    $("sort").addEventListener("change", draw);
    draw();
  });
}
