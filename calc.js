"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const COLORS = ["#121212", "#ffd400", "#2340f5", "#8fa0ff", "#0b8a47"];

  data().then((d) => {
    const list = d.countries.filter((c) => c.flightEUR);
    const want = new URLSearchParams(location.search).get("c");
    const first = list.some((c) => c.cc === want) ? want : "am";
    $("c-cc").innerHTML = list.map((c) => `<label><input type="radio" name="cc" value="${esc(c.cc)}"${c.cc === first ? " checked" : ""}><span>${flag(c.cc)}${esc(c.name)}</span></label>`).join("");
    $("c-note").textContent = d.meta.calcNote;

    const draw = () => {
      const c = list.find((x) => x.cc === document.querySelector("input[name=cc]:checked").value);
      const flat = document.querySelector("input[name=home]:checked").value === "flat";
      const m = +document.querySelector("input[name=m]:checked").value;
      const save = Math.max(0, +$("c-save").value || 0);
      const inc = Math.max(0, +$("c-inc").value || 0);
      const rent = Math.round(c.rentEUR * (flat ? 1.8 : 1));
      const life = c.livingEUR - c.rentEUR + rent;
      const rows = [
        ["Билет в одну сторону", c.flightEUR, "с багажом, из Москвы"],
        ["Первая неделя", c.hostelEUR * 7 + 15 * 7, `хостел ${eur(c.hostelEUR)} за ночь и еда, пока ищете жильё`],
        ["Документы", c.docsEUR, c.visaFreeDays ? "переводы, апостиль, страховка" : "виза, переводы, апостиль, страховка"],
        ["Залог за жильё", rent, "обычно месяц аренды, его потом возвращают"],
        [`Жизнь ${m} мес.`, life * m, `${m} × ${eur(life)}: аренда ${eur(rent)}, остальное еда, транспорт и связь`],
      ];
      const total = rows.reduce((s, r) => s + r[1], 0);
      const have = save + inc * m;
      $("c-where").innerHTML = `${flag(c.cc)}${esc(c.name)} · ${flat ? "студия" : "комната"} · ${m} мес.`;
      $("c-total").textContent = eur(total);
      $("c-verdict").innerHTML = have >= total
        ? `<b class="ok">Хватает.</b> Останется ~${eur(have - total)}${inc ? " с учётом дохода" : ""}.`
        : `<b class="no">Не хватает ~${eur(total - have)}.</b> Можно взять комнату вместо студии, заложить меньше месяцев${inc ? "" : " или указать доход, если он будет"}.`;
      $("c-bar").innerHTML = rows.map((r, i) => `<span style="flex:${r[1]};background:${COLORS[i]}"></span>`).join("");
      $("c-rows").innerHTML = rows.map((r, i) => `
        <div class="c-row"><i style="background:${COLORS[i]}"></i><span><b>${esc(r[0])}</b><small>${esc(r[2])}</small></span><span class="c-sum">${eur(r[1])}</span></div>`).join("")
        + `<div class="c-row c-tot"><span></span><span><b>Итого</b></span><span class="c-sum">${eur(total)}</span></div>`;
      history.replaceState(null, "", `?c=${c.cc}`);
    };
    $("cform").addEventListener("input", draw);
    $("cform").addEventListener("change", draw);
    draw();
  });
}
