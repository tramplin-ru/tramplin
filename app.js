"use strict";
// Страница подбора.
{
  const { $, esc, data } = window.T;

  function readProfile() {
    const langs = { en: $("en").value, ru: "C2" }; // уезжают из России: русский есть всегда
    for (const i of document.querySelectorAll(".langs input:checked")) langs[i.value] = i.value === "ru" ? "C2" : "B2";
    return {
      types: GOALS[$("goal").value] || GOALS.all,
      onlyEnRu: $("onlyEnRu").checked,
      ground: $("ground").checked,
      age: Number($("age").value) || 0,
      savings: Number($("savings").value) || 0,
      save: Number($("save").value) || 0,
      income: Number($("income").value) || 0,
      edu: $("edu").value,
      zagran: $("zagran").value,
      urgent: $("urgent").checked,
      risks: [...document.querySelectorAll("#risks input:checked")].map((i) => i.value),
      langs,
    };
  }

  const GOALS = {
    all: ["live", "nomad", "study", "scholarship", "volunteer", "work", "asylum"],
    nomad: ["nomad", "volunteer"], live: ["live"], study: ["study", "scholarship"], work: ["work"],
    scholarship: ["scholarship"], volunteer: ["volunteer", "nomad"],
  };
  const EN_HINT = {
    A0: "Учить придётся с нуля, это нормально. Пока проще там, где понимают русский.",
    A1: "Знаете отдельные слова и фразы.",
    A2: "Объяснитесь в магазине и в простом разговоре.",
    B1: "Поддержите разговор и поймёте простой текст.",
    B2: "Сможете учиться на английском. Обычно это нужно вузам.",
    C1: "Свободно читаете, пишете и говорите.",
  };
  const GOAL_HINT = {
    all: "Покажем все варианты.",
    live: "Переехать туда, где можно жить без визы, и работать удалённо.",
    nomad: "Жить за еду и кровать в хостелах и на фермах, волонтёрские программы.",
    study: "Вузы и языковые курсы. Стипендии добавим, когда перепроверим.",
    scholarship: "Учёба, жильё и перелёт за счёт программы.",
    volunteer: "Проект на 2–12 месяцев с жильём и карманными.",
    work: "Работа по договору или своё ИП.",
  };
  const ZAGRAN_HINT = {
    yes: "Многим странам нужен паспорт, который действует ещё полгода после въезда.",
    short: "Проверьте требования страны к сроку паспорта. Новый оформляют до 1 месяца.",
    no: "Без него — только туда, куда пускают по внутреннему. Оформление до 1 месяца по прописке.",
  };
  // Ответы хранятся только в адресе после #: браузер не отправляет эту часть на сервер
  const FIELDS = ["age", "savings", "en", "zagran", "goal", "save", "income", "edu"];
  function toHash() {
    const q = new URLSearchParams();
    const done = new URLSearchParams(location.hash.slice(1)).get("done"); // отметки плана не теряем
    for (const f of FIELDS) q.set(f, $(f).value);
    q.set("langs", [...document.querySelectorAll(".langs input:checked")].map((i) => i.value).join("."));
    if ($("onlyEnRu").checked) q.set("enru", "1");
    if ($("ground").checked) q.set("ground", "1");
    if ($("urgent").checked) q.set("urgent", "1");
    const rk = [...document.querySelectorAll("#risks input:checked")].map((i) => i.value);
    if (rk.length) q.set("r", rk.join("."));
    if (done) q.set("done", done);
    const plan = new URLSearchParams(location.hash.slice(1)).get("a"); // выбор маршрута на главной
    if (plan) q.set("a", plan);
    const main = new URLSearchParams(location.hash.slice(1)).get("m");
    if (plan && main) q.set("m", main);
    history.replaceState(null, "", "#" + q);
  }
  function fromHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (!q.has("age")) return;
    for (const f of FIELDS) if (q.has(f)) $(f).value = q.get(f);
    const langs = (q.get("langs") || "").split(".");
    for (const i of document.querySelectorAll(".langs input")) i.checked = langs.includes(i.value);
    $("onlyEnRu").checked = q.get("enru") === "1";
    $("ground").checked = q.get("ground") === "1";
    $("urgent").checked = q.get("urgent") === "1";
  }
  fromHash();
  T.profile = readProfile; // для экрана маршрута

  function hints(d) {
    moreState();
    $("en-hint").textContent = EN_HINT[$("en").value] || "";
    $("goal-hint").textContent = GOAL_HINT[$("goal").value] || "";
    $("zagran-hint").textContent = ZAGRAN_HINT[$("zagran").value] || "";
    const save = d.countries.filter((c) => c.groundEUR && c.flightEUR).map((c) => c.flightEUR - c.groundEUR);
    if (save.length) $("ground-txt").textContent = `Еду по земле (дешевле на ${Math.min(...save) === Math.max(...save) ? "" : Math.min(...save) + "\u2060–\u2060"}${Math.max(...save)}\u00a0€)`;
  }

  // Сбрасываем всё: ответы, особые риски и выбранный маршрут (его слушает route.js)
  function resetAll() {
    history.replaceState(null, "", location.pathname);
    $("form").reset();
    document.querySelectorAll("#risks input").forEach((i) => { i.checked = false; });
    $("form").dispatchEvent(new Event("change"));
  }
  // «Уточнить ответы»: в закрытом виде показываем, что уже изменено
  function moreState() {
    const out = [], text = (id) => $(id).selectedOptions[0].textContent;
    if ($("goal").value !== "all") out.push(text("goal"));
    if ($("ground").checked) out.push("по земле");
    if ($("urgent").checked) out.push("срочно");
    if ($("save").value !== $("save").defaultValue) out.push(`откладываю ${$("save").value || 0} €`);
    if ($("income").value !== $("income").defaultValue) out.push(`доход ${$("income").value || 0} €`);
    if ($("edu").value !== "college") out.push(text("edu"));
    for (const i of document.querySelectorAll(".langs input:checked, #risks input:checked")) out.push(i.nextElementSibling.textContent);
    if ($("onlyEnRu").checked) out.push("только русский и английский");
    $("more-n").hidden = !out.length;
    $("more-n").textContent = out.length;
    $("more-sub").textContent = out.length ? out.join(" · ") : "цель, дорога, доход, языки, особые риски";
  }
  $("more-reset").addEventListener("click", resetAll);
  $("more-done").addEventListener("click", () => { $("more").open = false; $("more").querySelector("summary").focus({ preventScroll: true }); $("route").scrollIntoView({ block: "start" }); });
  // Ссылка-подсказка из итога открывает панель сразу на рисках
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-more-open]")) return;
    $("more").open = true;
    $("risks").closest("fieldset").scrollIntoView({ block: "center" });
    $("risks").querySelector("input")?.focus({ preventScroll: true });
  });

  document.addEventListener("click", (ev) => { if (ev.target.closest("[data-reset]")) resetAll(); });

  data().then((d) => {
    const rq = (new URLSearchParams(location.hash.slice(1)).get("r") || "").split(".");
    $("risks").innerHTML = T.riskChips(d, rq);
    const links = () => document.querySelectorAll('a[href="raschet.html"], a[href^="raschet.html#sav"]').forEach((l) => { l.href = `raschet.html#sav=${encodeURIComponent($("savings").value)}${$("ground").checked ? "&way=ground" : ""}`; });
    const upd = () => { hints(d); toHash(); links(); };
    document.querySelector(".quick-sum").addEventListener("click", (ev) => {
      const b = ev.target.closest("button[data-sum]");
      if (!b) return;
      $("savings").value = b.dataset.sum;
      upd();
    });
    $("form").addEventListener("input", upd);
    $("form").addEventListener("change", upd);
    hints(d); links();
  }).catch((err) => {
    $("rs-list").innerHTML = `<p class="empty">Не удалось загрузить данные. Проверьте интернет и обновите страницу.</p>`;
    console.error(err);
  });
  $("buddy").innerHTML = T.companions("Общий чат для всех, кто собирается уезжать: в любую страну, учиться, волонтёрить или просто жить.");
}
