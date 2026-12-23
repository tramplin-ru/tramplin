"use strict";
{
  const { $, esc, eur, data, flag, army } = window.T;
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  data().then((d) => {
    const routesOf = (cc) => d.routes.filter((r) => r.cc === cc);
    const shut = (c) => c.status === "closed" || (c.status === "restricted" && !routesOf(c.cc).length);
    // Закрытые страны: одна строка на каждую причину
    const shutList = (cs) => [...new Set(cs.map((c) => c.entry))].map((why) => `<p><span>${esc(why)}</span>${cs.filter((c) => c.entry === why).map((c) => `<a href="strana.html?c=${esc(c.cc)}">${flag(c.cc)}${esc(c.name)}</a>`).join("")}</p>`).join("");
    const mark = (cc) => { const a = army(d, cc); return a ? `<span class="arm">Призывнику: <b class="risk ${a.cls}">${a.word}</b></span>` : ""; };
    const card = (c) => {
      const n = routesOf(c.cc).length;
      const free = c.visaFreeText ? `без визы, ${esc(c.visaFreeText)}` : c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} ${plural(c.visaFreeDays, "день", "дня", "дней")} без визы` : "нужна виза";
      return `
        <a class="ccard ${esc(c.status)}" href="strana.html?c=${esc(c.cc)}">
          ${c.photo ? `<img src="${esc(c.photo.small)}" alt="" width="480" height="218" loading="lazy">` : `<span class="ccard-ph"></span>`}
          <span class="ccard-b">
            <span class="ccard-n">${flag(c.cc)}${esc(c.name)}</span>
            <b class="${c.visaFreeDays ? "ok" : ""}">${free}${c.doc === "internal" ? " · по паспорту РФ" : ""}</b>
            ${mark(c.cc)}
            <span class="ccard-m"><span>жизнь ~${eur(c.livingEUR)}</span><span>комната от ${eur(c.rentEUR)}</span><span>${n} ${plural(n, "путь", "пути", "путей")}</span></span>
          </span>
        </a>`;
    };
    // Части света; длинная группа свёрнута, пока не выбраны фильтры или сортировка
    const REGIONS = [["near", "Поближе"], ["eu", "Европа по визе"], ["asia", "Азия"], ["latam", "Латинская Америка"]], FEW = 4;
    const opened = new Set();
    const groups = (list, all) => REGIONS.map(([id, name]) => {
      const cs = list.filter((c) => (c.region || "near") === id), cut = !all && cs.length > 8 && !opened.has(id);
      return cs.length ? `<h2 class="cg">${name} <sup>${cs.length}</sup></h2><div class="ccards" data-g="${id}">${(cut ? cs.slice(0, FEW) : cs).map(card).join("")}</div>${cut ? `<button type="button" class="btn2 quiet cg-more" data-more="${id}">Показать ещё ${cs.length - FEW} ${plural(cs.length - FEW, "страну", "страны", "стран")}</button>` : ""}` : "";
    }).join("");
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
      $("countries").innerHTML = !d.countries.length ? T.REBUILD : list.length ? (sort === "routes" ? groups(list, on.size) : `<div class="ccards">${list.map(card).join("")}</div>`)
        : `<p class="empty">Таких стран нет. Снимите одну из кнопок выше.</p>`;
    };
    $("vf").innerHTML = (d.visaFree?.list || []).map((x) => `<li>${flag(x.cc)}<div><b>${esc(x.name)}</b> <span>${esc(x.term)}${x.internal ? " · по паспорту РФ" : ""}</span>${mark(x.cc)}<small>${esc(x.note)} <a href="${esc(x.url)}" rel="noopener noreferrer" target="_blank">Источник</a></small></div></li>`).join("");
    $("closed").innerHTML = shutList(d.countries.filter(shut));
    $("refusals").innerHTML = d.visaRefusals.map((x) => `<li>${esc(x)}</li>`).join("");
    $("countries").addEventListener("click", (e) => {
      const id = e.target.closest("[data-more]")?.dataset.more; if (!id) return;
      opened.add(id); draw(); document.querySelectorAll(`[data-g="${id}"] a`)[FEW]?.focus();
    });
    $("cf").addEventListener("change", draw);
    $("sort").addEventListener("change", draw);
    draw();
  });
}
