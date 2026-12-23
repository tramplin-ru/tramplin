"use strict";
{
  const { $, esc, eur, data, flag } = window.T;
  const COLORS = ["#121212", "#e2652f", "#1f6f8b", "#8fa0ff", "#0b8a47", "#e5533a", "#7a5af8", "#9b9b9b"];

  data().then((d) => {
    if (d.zeroPlan) $("zero-plan").innerHTML = T.plan("z", d.zeroPlan, "План на 8 недель");
    $("saveup").innerHTML = d.saveUp.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    const list = d.countries.filter((c) => c.flightEUR);
    if (!list.length) {
      document.querySelector(".calc").innerHTML = `<p class="empty">Страны пока не добавлены: мы проверяем цены и правила и вносим страны по одной. Загляните позже — а пока <a href="podgotovka.html">план подготовки</a> и <a href="zhilyo.html">где жить дёшево</a>.</p>`;
      return;
    }
    // Суммы держим после #: эту часть адреса браузер не отправляет на сервер. Старые ссылки с ? тоже понимаем.
    const q = new URLSearchParams(location.search);
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) q.set(k, v);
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
    if (q.has("study")) pick("study", q.get("study"));
    if (q.has("way")) pick("way", q.get("way"));
    $("c-back").checked = q.get("back") === "1";
    $("c-rate").value = q.get("rate") || d.meta.rubPerEUR;
    $("c-pick").innerHTML = list.map((c) => `<option value="${esc(c.cc)}"${c.cc === first ? " selected" : ""}>${esc(c.name)}</option>`).join("");
    $("c-pick").addEventListener("change", () => { pick("cc", $("c-pick").value); draw(); });

    const draw = () => {
      const c = list.find((x) => x.cc === document.querySelector("input[name=cc]:checked").value);
      $("c-pick").value = c.cc;
      $("c-warn").hidden = c.status === "open";
      $("c-warn").innerHTML = c.status === "open" ? "" : `<b>Для граждан РФ есть ограничения.</b> ${esc(c.entry)}. Сначала проверьте условия в посольстве.`;
      const home = document.querySelector("input[name=home]:checked").value;
      const flat = home === "flat", help = home === "help";
      $("c-way-box").hidden = !c.groundEUR;
      const ground = c.groundEUR && document.querySelector("input[name=way]:checked").value === "ground";
      const m = +document.querySelector("input[name=m]:checked").value;
      const save = Math.max(0, +$("c-save").value || 0);
      const inc = Math.max(0, +$("c-inc").value || 0);
      const rent = help ? 0 : Math.round(c.rentEUR * (flat ? 1.8 : 1));
      const life = help ? Math.round((c.livingEUR - c.rentEUR) * 0.4) : c.livingEUR - c.rentEUR + rent;
      // Нет цены учёбы — не даём выбрать её: иначе итог был бы занижен
      const paid = document.querySelector("input[name=study][value=paid]");
      paid.disabled = !c.studyEUR;
      if (paid.disabled && paid.checked) pick("study", "none");
      const study = document.querySelector("input[name=study]:checked").value === "paid";
      $("c-study-hint").textContent = c.studyNote ? `${c.name}: ${c.studyNote}.` : `${c.name}: стоимость учёбы пока не собрали, смотрите пути на странице страны.`;
      const lifeRow = c.proofEUR
        ? ["Блокированный счёт для визы", Math.max(c.proofEUR, life * m), `${c.proofNote}. Это ваши деньги на жизнь, но положить их на счёт нужно до визы`]
        : [`Жизнь ${m} мес.`, life * m, help ? `${m} × ${eur(life)}: жильё за помощь, часто с едой; остальное связь, транспорт, мелочи` : `${m} × ${eur(life)}: аренда ${eur(rent)}, остальное еда, транспорт и связь`];
      const rows = [
        ground ? ["Дорога по земле", c.groundEUR, c.groundNote] : ["Билет в одну сторону", c.flightEUR, "самолёт с багажом, из Москвы"],
        help ? ["Первые ночи", c.hostelEUR * 3 + 15 * 3, `3 ночи в хостеле по ${eur(c.hostelEUR)} и еда, пока добираетесь до хоста`]
          : ["Первая неделя", c.hostelEUR * 7 + 15 * 7, `хостел ${eur(c.hostelEUR)} за ночь и еда, пока ищете жильё. Это запас: если найдёте жильё сразу, деньги останутся`],
        help ? ["Страховка и мелочи", 60, "медицинская страховка на месяц, SIM-карта"] : ["Документы", c.docsEUR, c.visaFreeDays ? "переводы, апостиль, страховка" : "виза, переводы, апостиль, страховка"],
        help ? ["Взнос площадки", 50, "Workaway, Worldpackers или WWOOF, около 50 € в год"] : ["Залог за жильё", rent, "обычно месяц аренды, его потом возвращают"],
        lifeRow,
      ];
      if (study && c.studyEUR) rows.push(["Учёба, первый год", c.studyEUR, c.studyNote]);
      const needEn = d.routes.some((r) => r.cc === c.cc && r.type === "study" && r.languages.some((l) => l.lang === "en" && l.level >= "B2"));
      const hasRu = d.routes.some((r) => r.cc === c.cc && r.languages.some((l) => l.lang === "ru"));
      if (study && needEn && !hasRu) rows.push(["Экзамен по английскому", 250, "IELTS или TOEFL, если вуз требует сертификат. В России их сейчас не сдать, придётся ехать в соседнюю страну"]);
      if ($("c-back").checked) rows.push(["Запас на билет обратно", c.flightEUR, "не тратьте его: это ваша страховка на худший случай"]);
      const total = rows.reduce((s, r) => s + r[1], 0);
      const have = save + inc * m;
      $("c-where").innerHTML = `${flag(c.cc)}${esc(c.name)} · ${help ? "обмен трудом" : flat ? "студия" : "комната"} · ${m} мес.`;
      $("c-total").textContent = eur(total);
      const rate = Math.max(1, +$("c-rate").value || d.meta.rubPerEUR);
      $("c-rub").textContent = `≈ ${Math.round(total * rate / 1000).toLocaleString("ru-RU")} тыс. ₽ по курсу ${rate} ₽ за €`;
      $("c-verdict").innerHTML = have >= total
        ? `<b class="ok">Хватает.</b> В запасе останется около ${eur(have - total)}${inc ? `, если доход ${eur(inc)} будет все ${m} мес` : ""}.`
        
        : c.proofEUR ? `<b class="no">Не хватает около ${eur(total - have)}.</b> Для визы в эту страну сумму на счёте уменьшить нельзя.`
        : `<b class="no">Не хватает около ${eur(total - have)}.</b> ${flat ? "Можно взять комнату вместо студии, заложить меньше месяцев" : "Можно заложить меньше месяцев"}${inc ? "" : " или указать доход, если он будет"}.`;
      $("c-bar").innerHTML = rows.map((r, i) => `<span style="flex:${r[1]};background:${COLORS[i]}"></span>`).join("");
      $("c-rows").innerHTML = rows.map((r, i) => `
        <div class="c-row"><i style="background:${COLORS[i]}"></i><span><b>${esc(r[0])}</b><small>${esc(r[2])}</small></span><span class="c-sum">${eur(r[1])}</span></div>`).join("")
        + `<div class="c-row c-tot"><span></span><span><b>Итого</b></span><span class="c-sum">${eur(total)}</span></div>`;
      const done = new URLSearchParams(location.hash.slice(1)).get("done"); // отметки плана не теряем
      history.replaceState(null, "", `${location.pathname}#c=${c.cc}&home=${home}${ground ? "&way=ground" : ""}&m=${m}&sav=${save}&inc=${inc}&study=${study ? "paid" : "none"}&rate=${rate}${$("c-back").checked ? "&back=1" : ""}${done ? "&done=" + encodeURIComponent(done) : ""}`);
      $("c-tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: location.href, text: `Сколько стоит переезд: ${c.name}, ${m} мес. — ${eur(total)}. Расчёт на Трамплине` });
    };
    $("c-share").addEventListener("click", () => {
      navigator.clipboard?.writeText(location.href).then(
        () => { $("c-share-note").textContent = "Ссылка скопирована."; },
        () => { $("c-share-note").textContent = "Скопируйте адрес из строки браузера."; });
    });
    $("c-rate").addEventListener("input", draw);
    $("cform").addEventListener("input", draw);
    $("cform").addEventListener("change", draw);
    const toZero = location.hash === "#zero";
    draw();
    if (toZero) requestAnimationFrame(() => $("zero").scrollIntoView({ block: "start" }));
  });
}
