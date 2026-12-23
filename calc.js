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
    // Самый дешёвый вариант — жильё за помощь. Где таких путей у нас нет, начинаем с комнаты
    let homeAuto = !q.has("home");
    const cheapHome = (cc) => d.routes.some((r) => r.cc === cc && r.type === "nomad") ? "help" : "room";
    pick("home", q.get("home") || cheapHome(first));
    if (q.has("m")) pick("m", q.get("m"));
    if (q.has("sav")) $("c-save").value = q.get("sav");
    if (q.has("inc")) $("c-inc").value = q.get("inc");
    if (q.has("study")) pick("study", q.get("study"));
    if (q.has("way")) pick("way", q.get("way"));
    $("c-back").checked = q.get("back") === "1";
    $("c-rate").value = q.get("rate") || d.meta.rubPerEUR;
    $("c-pick").innerHTML = list.map((c) => `<option value="${esc(c.cc)}"${c.cc === first ? " selected" : ""}>${esc(c.name)}</option>`).join("");
    $("c-pick").addEventListener("change", () => { pick("cc", $("c-pick").value); if (homeAuto) pick("home", cheapHome($("c-pick").value)); draw(); });

    // Все строки расчёта. Одна функция и для итога, и для трёх готовых вариантов
    function rowsOf(c, { home, m, ground, study, back }) {
      const flat = home === "flat", help = home === "help";
      const rent = help ? 0 : Math.round(c.rentEUR * (flat ? 1.8 : 1));
      const life = help ? Math.round((c.livingEUR - c.rentEUR) * 0.4) : c.livingEUR - c.rentEUR + rent;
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
      if (back) rows.push(["Запас на билет обратно", c.flightEUR, "не тратьте его: это ваша страховка на худший случай"]);
      return rows;
    }
    const sum = (rows) => rows.reduce((s, r) => s + r[1], 0);
    const VARS = [["help", 1, "Минимум", "жильё за помощь, 1 месяц"], ["room", 1, "Своя комната", "аренда, 1 месяц"], ["room", 3, "С запасом", "аренда, 3 месяца"]];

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
      // Нет цены учёбы — не даём выбрать её: иначе итог был бы занижен
      const paid = document.querySelector("input[name=study][value=paid]");
      paid.disabled = !c.studyEUR;
      if (paid.disabled && paid.checked) pick("study", "none");
      const study = document.querySelector("input[name=study]:checked").value === "paid";
      $("c-study-hint").textContent = c.studyNote ? `${c.name}: ${c.studyNote}.` : `${c.name}: стоимость учёбы пока не собрали, смотрите пути на странице страны.`;
      const opts = { home, m, ground, study, back: $("c-back").checked };
      const rows = rowsOf(c, opts), total = sum(rows);
      $("c-sc").innerHTML = VARS.filter(([h]) => h !== "help" || cheapHome(c.cc) === "help").map(([h, n, t, x]) => `<button type="button" data-h="${h}" data-m="${n}" aria-pressed="${h === home && n === m}"><span>${t}</span><b>${eur(sum(rowsOf(c, { ...opts, home: h, m: n })))}</b><small>${x}</small></button>`).join("");
      // Почему здесь больше, чем «от N €» в подборе
      const base = d.routes.find((r) => r.cc === c.cc && r.type === (help ? "nomad" : "live"));
      const low = base && T.byLand(d, base, { ground, zagran: "yes" }).startEUR;
      $("c-min").hidden = !base || low >= total;
      if (base) $("c-min").innerHTML = `<b>В подборе у этого пути «от ${eur(low)}».</b> Это самый минимум. Здесь считаем с запасом: ${help ? "первые ночи в хостеле, страховка и SIM-карта" : `первая неделя в хостеле, залог и жизнь на ${m} мес. целиком`}${study ? ", учёба" : ""}.`;
      const have = save + inc * m;
      $("c-where").innerHTML = `${flag(c.cc)}${esc(c.name)} · ${help ? "обмен трудом" : flat ? "студия" : "комната"} · ${m} мес.`;
      $("c-total").textContent = eur(total);
      const rate = Math.max(1, +$("c-rate").value || d.meta.rubPerEUR);
      $("c-rub").textContent = `≈ ${Math.round(total * rate / 1000).toLocaleString("ru-RU")} тыс. ₽ по курсу ${rate} ₽ за €`;
      const tips = [!help && cheapHome(c.cc) === "help" ? "жить за помощь" : flat ? "взять комнату" : "", m > 1 ? "заложить меньше месяцев" : "", c.groundEUR && !ground ? "ехать по земле" : ""].filter(Boolean);
      $("c-verdict").innerHTML = have >= total
        ? `<b class="ok">Хватает.</b> В запасе останется около ${eur(have - total)}${inc ? `, если доход ${eur(inc)} будет все ${m} мес` : ""}.`
        
        : c.proofEUR ? `<b class="no">Не хватает около ${eur(total - have)}.</b> Для визы в эту страну сумму на счёте уменьшить нельзя.`
        : `<b class="no">Не хватает около ${eur(total - have)}.</b> ${tips.length ? `Дешевле, если ${tips.join(" или ")}. ` : ""}<a href="#zero" data-zero>Как собрать первые деньги</a>.`;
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
    $("c-sc").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-h]");
      if (!b) return;
      homeAuto = false;
      pick("home", b.dataset.h); pick("m", b.dataset.m); draw();
      $("c-sc").querySelector(`[data-h="${b.dataset.h}"][data-m="${b.dataset.m}"]`).focus({ preventScroll: true });
    });
    // Без перехода по #: в адресе лежит сам расчёт
    $("c-verdict").addEventListener("click", (ev) => { if (ev.target.closest("[data-zero]")) { ev.preventDefault(); $("zero").scrollIntoView({ block: "start" }); } });
    $("cform").addEventListener("change", (ev) => {
      if (ev.target.name === "home") homeAuto = false;
      if (ev.target.name === "cc" && homeAuto) pick("home", cheapHome(ev.target.value));
    });
    $("c-rate").addEventListener("input", draw);
    $("cform").addEventListener("input", draw);
    $("cform").addEventListener("change", draw);
    const toZero = location.hash === "#zero";
    draw();
    if (toZero) requestAnimationFrame(() => $("zero").scrollIntoView({ block: "start" }));
  });
}
