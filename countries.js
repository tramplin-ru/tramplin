"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  data().then((d) => {
    const routesOf = (cc) => d.routes.filter((r) => r.cc === cc);
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
    const tile = (c) => {
      const n = routesOf(c.cc).length;
      const free = c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} ${plural(c.visaFreeDays, "день", "дня", "дней")} без визы` : "нужна виза";
      const doc = c.doc === "internal" ? "можно по паспорту РФ" : "";
      const cost = c.status === "closed" ? esc(c.entry)
        : c.livingEUR ? `~${eur(c.livingEUR)} в месяц · комната от ${eur(c.rentEUR)}` : esc(c.living);
      return `
        <a class="ccard ${esc(c.status)}" href="strana.html?c=${esc(c.cc)}">
          <h2>${flag(c.cc)}${esc(c.name)}</h2>
          <p class="entry"><span class="${c.visaFreeDays ? "ok" : ""}">${free}</span>${doc ? ` · ${doc}` : ""}</p>
          <p class="cost">${cost}</p>
          <p class="more">${n ? `${n} ${plural(n, "путь", "пути", "путей")}` : "подробнее"} <span aria-hidden="true">→</span></p>
        </a>`;
    };

    const draw = () => {
      const on = new Set([...document.querySelectorAll("#cf input:checked")].map((i) => i.value));
      const sort = $("sort").value;
      const list = d.countries.filter((c) => c.status !== "closed").filter((c) =>
        (!on.has("visafree") || c.visaFreeDays) &&
        (!on.has("internal") || c.doc === "internal") &&
        (!on.has("cheap") || (c.livingEUR && c.livingEUR <= 700)) &&
        (!on.has("enru") || routesOf(c.cc).some(enRu))
      ).sort((a, b) =>
        sort === "cheap" ? (a.livingEUR ?? 1e9) - (b.livingEUR ?? 1e9)
        : sort === "free" ? b.visaFreeDays - a.visaFreeDays
        : sort === "name" ? a.name.localeCompare(b.name, "ru")
        : routesOf(b.cc).length - routesOf(a.cc).length);
      $("countries").innerHTML = list.length ? list.map(tile).join("")
        : `<p class="empty">Таких стран нет. Снимите одну из кнопок выше.</p>`;
    };
    $("closed").innerHTML = d.countries.filter((c) => c.status === "closed").map(tile).join("");
    $("cf").addEventListener("change", draw);
    $("sort").addEventListener("change", draw);
    draw();
  });
}
