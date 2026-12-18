"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  data().then((d) => {
    const routesOf = (cc) => d.routes.filter((r) => r.cc === cc);
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");

    const draw = () => {
      const budget = Number($("budget").value);
      $("budget-out").textContent = budget >= 1200 ? "любой" : `до ${eur(budget)}`;
      const types = [...document.querySelectorAll("#types input:checked")].map((i) => i.value);
      const internal = document.querySelector("input[name=doc]:checked").value === "internal";
      const sort = $("sort").value;

      const list = d.countries.filter((c) => {
        const rs = routesOf(c.cc);
        if (c.status === "closed") return $("showclosed").checked;
        if (c.livingEUR && c.livingEUR > budget) return false;
        if (types.length && !rs.some((r) => types.includes(r.type))) return false;
        if (internal && c.doc !== "internal") return false;
        if ($("visafree").checked && !c.visaFreeDays) return false;
        if ($("enru").checked && !rs.some(enRu)) return false;
        return true;
      }).sort((a, b) => {
        if ((a.status === "closed") !== (b.status === "closed")) return a.status === "closed" ? 1 : -1;
        if (sort === "cheap") return (a.livingEUR ?? 1e9) - (b.livingEUR ?? 1e9);
        if (sort === "free") return b.visaFreeDays - a.visaFreeDays;
        if (sort === "name") return a.name.localeCompare(b.name, "ru");
        return routesOf(b.cc).length - routesOf(a.cc).length;
      });

      $("count").textContent = list.filter((c) => c.status !== "closed").length;
      $("countries").innerHTML = list.length ? list.map((c) => {
        const n = routesOf(c.cc).length;
        const free = c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} ${plural(c.visaFreeDays, "день", "дня", "дней")} без визы` : "нужна виза";
        const row = (label, value, hint) => `
          <div class="cost"><span>${label}</span><b>${value}</b><i title="${esc(hint)}" aria-label="${esc(hint)}">i</i></div>`;
        return `
        <article class="ccard ${esc(c.status)}">
          <h2>${flag(c.cc)}${esc(c.name)}</h2>
          <p class="tags">
            <span>${c.doc === "internal" ? "Паспорт РФ" : "Загранпаспорт"}</span>
            <span class="${c.visaFreeDays ? "" : "need"}">${free}</span>
            <span>${n} ${plural(n, "путь", "пути", "путей")}</span>
          </p>
          ${c.status === "closed"
            ? `<p class="closed-note">${esc(c.entry)}</p>`
            : row("Стоимость жизни", c.livingEUR ? "~" + eur(c.livingEUR) : esc(c.living), "Примерно на одного человека в месяц, вместе с жильём") +
              row("Аренда комнаты", c.rentEUR ? "от " + eur(c.rentEUR) : "—", "Комната или студия, грубая оценка")}
          <a class="go" href="strana.html?c=${esc(c.cc)}">${c.status === "closed" ? "Почему закрыто" : "Хочу переехать"} <span aria-hidden="true">→</span></a>
        </article>`;
      }).join("") : `<p class="empty">По таким фильтрам стран нет. Попробуйте убрать пару галочек или поднять бюджет.</p>`;
    };
    $("cf").addEventListener("input", draw);
    $("cf").addEventListener("change", draw);
    $("cf").addEventListener("reset", () => setTimeout(draw));
    $("sort").addEventListener("change", draw);
    if (matchMedia("(max-width: 900px)").matches) for (const x of document.querySelectorAll("#cf details")) x.open = false;
    draw();
  });
}
