"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const COLORS = ["#121212", "#ffd400", "#2340f5", "#8fa0ff", "#0b8a47"];

  data().then((d) => {
    const list = d.countries.filter((c) => c.flightEUR);
    const q = new URLSearchParams(location.search);
    const want = q.get("c");
    const first = list.some((c) => c.cc === want) ? want : "am";
    $("c-cc").innerHTML = list.map((c) => `<label><input type="radio" name="cc" value="${esc(c.cc)}"${c.cc === first ? " checked" : ""}><span>${flag(c.cc)}${esc(c.name)}</span></label>`).join("");
    $("c-note").textContent = d.meta.calcNote;
    // Параметры расчёта из ссылки
    const pick = (name, v) => { const i = document.querySelector(`input[name=${name}][value="${v}"]`); if (i) i.checked = true; };
    if (q.has("home")) pick("home", q.get("home"));
    if (q.has("m")) pick("m", q.get("m"));
    if (q.has("sav")) $("c-save").value = q.get("sav");
    if (q.has("inc")) $("c-inc").value = q.get("inc");
    $("c-pick").innerHTML = list.map((c) => `<option value="${esc(c.cc)}"${c.cc === first ? " selected" : ""}>${esc(c.name)}</option>`).join("");
    $("c-pick").addEventListener("change", () => { pick("cc", $("c-pick").value); draw(); });

    const draw = () => {
      const c = list.find((x) => x.cc === document.querySelector("input[name=cc]:checked").value);
      $("c-pick").value = c.cc;
      $("c-warn").hidden = c.status === "open";
      $("c-warn").innerHTML = c.status === "open" ? "" : `<b>Для граждан РФ есть ограничения.</b> ${esc(c.entry)}. Сначала проверьте условия в посольстве.`;
      const flat = document.querySelector("input[name=home]:checked").value === "flat";
      const m = +document.querySelector("input[name=m]:checked").value;
      const save = Math.max(0, +$("c-save").value || 0);
      const inc = Math.max(0, +$("c-inc").value || 0);
      const rent = Math.round(c.rentEUR * (flat ? 1.8 : 1));
      const life = c.livingEUR - c.rentEUR + rent;
      const rows = [
        ["Билет в одну сторону", c.flightEUR, "с багажом, из Москвы"],
        ["Первая неделя", c.hostelEUR * 7 + 15 * 7, `хостел ${eur(c.hostelEUR)} за ночь и еда, пока ищете жильё. Это запас: если найдёте жильё сразу, деньги останутся`],
        ["Документы", c.docsEUR, c.visaFreeDays ? "переводы, апостиль, страховка" : "виза, переводы, апостиль, страховка"],
        ["Залог за жильё", rent, "обычно месяц аренды, его потом возвращают"],
        [`Жизнь ${m} мес.`, life * m, `${m} × ${eur(life)}: аренда ${eur(rent)}, остальное еда, транспорт и связь`],
      ];
      const total = rows.reduce((s, r) => s + r[1], 0);
      const have = save + inc * m;
      $("c-where").innerHTML = `${flag(c.cc)}${esc(c.name)} · ${flat ? "студия" : "комната"} · ${m} мес.`;
      $("c-total").textContent = eur(total);
      $("c-verdict").innerHTML = have >= total
        ? `<b class="ok">Хватает.</b> В запасе останется около ${eur(have - total)}${inc ? `, если доход ${eur(inc)} будет все ${m} мес` : ""}.`
        : `<b class="no">Не хватает около ${eur(total - have)}.</b> ${flat ? "Можно взять комнату вместо студии, заложить меньше месяцев" : "Можно заложить меньше месяцев"}${inc ? "" : " или указать доход, если он будет"}.`;
      $("c-bar").innerHTML = rows.map((r, i) => `<span style="flex:${r[1]};background:${COLORS[i]}"></span>`).join("");
      $("c-rows").innerHTML = rows.map((r, i) => `
        <div class="c-row"><i style="background:${COLORS[i]}"></i><span><b>${esc(r[0])}</b><small>${esc(r[2])}</small></span><span class="c-sum">${eur(r[1])}</span></div>`).join("")
        + `<div class="c-row c-tot"><span></span><span><b>Итого</b></span><span class="c-sum">${eur(total)}</span></div>`;
      history.replaceState(null, "", `?c=${c.cc}&home=${flat ? "flat" : "room"}&m=${m}&sav=${save}&inc=${inc}`);
    };
    $("c-share").addEventListener("click", () => {
      navigator.clipboard?.writeText(location.href).then(
        () => { $("c-share-note").textContent = "Ссылка скопирована."; },
        () => { $("c-share-note").textContent = "Скопируйте адрес из строки браузера."; });
    });
    $("cform").addEventListener("input", draw);
    $("cform").addEventListener("change", draw);
    draw();
  });
}
