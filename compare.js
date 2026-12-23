"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  data().then((d) => {
    const list = d.countries.filter((c) => c.status !== "closed" && c.livingEUR);
    const q = new URLSearchParams(location.search);
    let chosen = [...new Set((q.get("c") || (matchMedia("(max-width: 700px)").matches ? "am,ge" : "am,ge,rs")).split(","))].filter((cc) => list.some((c) => c.cc === cc)).slice(0, 3);
    const move = (c) => c.flightEUR + c.hostelEUR * 7 + 105 + c.docsEUR + c.rentEUR + Math.max(c.livingEUR * 3, c.proofEUR || 0);
    const ROWS = [
      ["Въезд", (c) => esc(c.entry)],
      ["Без визы", (c) => c.visaFreeText ? esc(c.visaFreeText) : c.visaFreeDays >= 365 ? "год" : c.visaFreeDays ? `${c.visaFreeDays} дн.` : "нужна виза"],
      ["Паспорт", (c) => c.doc === "internal" ? "хватит внутреннего" : "нужен загранпаспорт"],
      ["Жизнь в месяц", (c) => "~" + eur(c.livingEUR)],
      ["Комната", (c) => "от " + eur(c.rentEUR)],
      ["Переезд и 3 месяца жизни", (c) => c.flightEUR ? `~${eur(move(c))}${c.proofEUR ? "<small>с блокированным счётом для визы</small>" : ""}` : "—"],
      ...(list.some((c) => c.studyNote) ? [["Учёба", (c) => esc(c.studyNote || "—")]] : []),
      ["Путей в базе", (c) => String(d.routes.filter((r) => r.cc === c.cc).length)],
      ["Самый дешёвый старт", (c) => { const r = d.routes.filter((x) => x.cc === c.cc).sort((a, b) => a.startEUR - b.startEUR)[0]; return r ? `~${eur(r.startEUR)}<small>${esc(r.title)}</small>` : "—"; }],
    ];
    const draw = () => {
      if (!list.length) { $("cmp").innerHTML = T.REBUILD; $("cmp-pick").innerHTML = ""; return; }
      $("cmp-pick").innerHTML = list.map((c) => `<label><input type="checkbox" value="${esc(c.cc)}"${chosen.includes(c.cc) ? " checked" : ""}${!chosen.includes(c.cc) && chosen.length >= 3 ? " disabled" : ""}><span>${flag(c.cc)}${esc(c.name)}</span></label>`).join("");
      const cs = chosen.map((cc) => list.find((c) => c.cc === cc));
      $("cmp").style.setProperty("--n", cs.length);
      $("cmp").innerHTML = cs.length ? `
        <div class="cmp-row cmp-h"><span></span>${cs.map((c) => `<a href="strana.html?c=${esc(c.cc)}">${flag(c.cc)}${esc(c.name)}</a>`).join("")}</div>
        ${ROWS.map(([t, f]) => `<div class="cmp-row"><span>${t}</span>${cs.map((c) => `<b data-c="${esc(c.name)}">${f(c)}</b>`).join("")}</div>`).join("")}`
        : `<p class="empty">Выберите страны выше.</p>`;
      history.replaceState(null, "", `?c=${chosen.join(",")}${location.hash}`);
    };
    $("cmp-pick").addEventListener("change", (e) => {
      const v = e.target.value;
      chosen = e.target.checked ? [...chosen, v].slice(0, 3) : chosen.filter((x) => x !== v);
      draw();
    });
    draw();
  });
}
