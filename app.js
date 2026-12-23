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
  const EN_HINT = { A0: "Есть пути, где хватит русского", A1: "Объяснитесь в магазине и в дороге", A2: "Объяснитесь в магазине и в дороге", B1: "Поддержите простой разговор", B2: "Хватит для учёбы на английском", C1: "Хватит для учёбы на английском" };
  const GOAL_HINT = {
    all: "Покажем все варианты.",
    live: "Переехать туда, где можно жить без визы, и работать удалённо.",
    nomad: "Жить за еду и кровать в хостелах и на фермах, волонтёрские программы.",
    study: "Вузы и языковые курсы. Стипендии добавим, когда перепроверим.",
    scholarship: "Учёба, жильё и перелёт за счёт программы.",
    volunteer: "Проект на 2–12 месяцев с жильём и карманными.",
    work: "Работа по договору или своё ИП.",
  };
  const ZAGRAN_HINT = { yes: "Нужен почти для всех стран", short: "Проверьте, сколько он должен действовать", no: "Пустят по внутреннему только в часть стран" };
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
    if (!q.has("age") && !q.has("zagran")) return;
    for (const f of FIELDS) if (q.has(f)) $(f).value = q.get(f);
    const langs = (q.get("langs") || "").split(".");
    for (const i of document.querySelectorAll(".langs input")) if (q.has("langs")) i.checked = langs.includes(i.value);
    $("onlyEnRu").checked = q.get("enru") === "1";
    $("ground").checked = q.get("ground") === "1";
    $("urgent").checked = q.get("urgent") === "1";
  }
  fromHash();
  T.profile = readProfile; // для экрана маршрута

  // Ползунок денег нелинейный: половина шкалы — до 1000 € по 50, вторая — до 5000 € по 250
  const HALF = 160;
  const toEUR = (x) => x <= HALF ? Math.round(x / 8) * 50 : 1000 + Math.round((x - HALF) / 10) * 250;
  const toPos = (v) => v <= 1000 ? Math.round(v / 50) * 8 : Math.min(2 * HALF, HALF + Math.round((v - 1000) / 250) * 10);
  const paint = (r) => r.style.setProperty("--p", `${(100 * (r.value - r.min)) / (r.max - r.min)}%`);
  // Кнопки и ползунки повторяют настоящие поля: из ссылки, карточек ситуаций и сброса тоже
  function controls() {
    const age = $("age-r"), sum = $("savings-r"), v = Number($("savings").value) || 0;
    age.value = $("age").value; sum.value = toPos(v);
    sum.setAttribute("aria-valuetext", `${v} €`);
    paint(age); paint(sum);
    document.querySelectorAll(".quick-sum button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.sum) === v)));
    const en = { A1: "A2", B1: "A2", C1: "B2" }[$("en").value] || $("en").value, z = $("zagran").value === "no" ? "no" : "yes";
    document.querySelector(`[name=en-s][value=${en}]`).checked = true;
    document.querySelector(`[name=zagran-s][value=${z}]`).checked = true;
    $("zshort").checked = $("zagran").value === "short";
    $("zshort").disabled = z === "no";
  }
  // Пока ползунок тянут, меняем только цифру; пересчёт — когда рука остановилась
  let wait = 0;
  for (const [r, f, val] of [["age-r", "age", (x) => x], ["savings-r", "savings", toEUR]]) {
    $(r).addEventListener("input", (ev) => {
      ev.stopPropagation();
      $(f).value = val(Number($(r).value));
      paint($(r)); $(r).setAttribute("aria-valuetext", $(f).value);
      clearTimeout(wait);
      wait = setTimeout(() => $(f).dispatchEvent(new Event("change", { bubbles: true })), 140);
    });
    $(r).addEventListener("change", (ev) => ev.stopPropagation());
  }
  // Стрелки на клавиатуре двигают деньги сразу на один шаг суммы
  $("savings-r").addEventListener("keydown", (ev) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
    if (!dir) return;
    ev.preventDefault();
    const r = $("savings-r"), x = Number(r.value);
    r.value = x + dir * (x < HALF || (x === HALF && dir < 0) ? 8 : 10);
    r.dispatchEvent(new Event("input", { bubbles: true }));
  });
  document.querySelectorAll(".seg").forEach((g) => g.addEventListener("change", (ev) => { $(g.dataset.for).value = ev.target.value; }));
  $("zshort").addEventListener("change", () => { $("zagran").value = $("zshort").checked ? "short" : "yes"; });

  function hints(d) {
    controls();
    moreState();
    // Пока ни один путь не требует английского, говорим об этом прямо
    $("en-hint").textContent = d.routes.some((r) => r.languages.some((l) => l.lang === "en")) ? EN_HINT[$("en").value] || "" : "Для путей ниже хватит русского";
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
    if ($("zagran").value === "short") out.push("паспорт истекает");
    if ($("save").value !== $("save").defaultValue) out.push(`откладываю ${$("save").value || 0} €`);
    if ($("income").value !== $("income").defaultValue) out.push(`доход ${$("income").value || 0} €`);
    if ($("edu").value !== "college") out.push(text("edu"));
    for (const i of document.querySelectorAll(".langs input:checked, #risks input:checked")) out.push(i.nextElementSibling.textContent);
    if ($("onlyEnRu").checked) out.push("только русский и английский");
    $("more-n").hidden = !out.length;
    $("more-n").textContent = out.length;
    $("more-sub").hidden = !out.length;
    $("more-sub").textContent = out.join(" · ");
  }
  $("more-reset").addEventListener("click", resetAll);
  const openMore = (on) => { $("more").hidden = !on; $("more-btn").setAttribute("aria-expanded", String(on)); };
  $("more-btn").addEventListener("click", () => openMore($("more").hidden));
  $("more-done").addEventListener("click", () => { openMore(false); $("more-btn").focus({ preventScroll: true }); $("route").scrollIntoView({ block: "start" }); });
  // Ссылка-подсказка из плана открывает параметры сразу на рисках
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-more-open]")) return;
    openMore(true);
    // после route.js: на телефоне он сначала закрывает шторку
    setTimeout(() => {
      $("risks").closest("fieldset").scrollIntoView({ block: "center" });
      $("risks").querySelector("input")?.focus({ preventScroll: true });
    }, 0);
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
