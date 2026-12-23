"use strict";
// Страница подбора.
{
  const { $, esc, data, date, evaluate, byLand, canLand, card } = window.T;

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

  let tab = "now";
  function render(d) {
    const p = readProfile();
    moreState();
    $("en-hint").textContent = EN_HINT[$("en").value] || "";
    $("goal-hint").textContent = GOAL_HINT[$("goal").value] || "";
    $("zagran-hint").textContent = ZAGRAN_HINT[$("zagran").value] || "";
    const enRu = (r) => r.languages.every((l) => l.lang === "en" || l.lang === "ru");
    // Срочный режим: только то, куда можно выехать в любой день, без приёмных кампаний и долгих оформлений
    const FAST = ["live", "nomad", "work"];
    const doc = (r) => T.country(d, r.cc)?.doc || "foreign";
    let all = d.routes.filter((r) => p.types.includes(r.type) && (!p.onlyEnRu || enRu(r)) && (!p.urgent || FAST.includes(r.type)))
      .map((r) => ({ ...evaluate(byLand(d, { ...r, doc: doc(r) }, p), p), risk: T.riskNotes(d, p.risks, r.cc) }));
    if (p.urgent) tab = "now";
    $("tabs").style.display = p.urgent ? "none" : "";
    $("results").classList.toggle("urgent-on", p.urgent);
    const save = d.countries.filter((c) => c.groundEUR && c.flightEUR).map((c) => c.flightEUR - c.groundEUR);
    if (save.length) $("ground-txt").textContent = `Еду по земле (дешевле на ${Math.min(...save) === Math.max(...save) ? "" : Math.min(...save) + "–"}${Math.max(...save)}\u00a0€)`.replace("–", "\u2060–\u2060");
    const groups = {
      now: ["Можно сейчас", all.filter((e) => e.ready).sort((a, b) => (p.urgent ? (a.r.doc === "internal" ? 0 : 1) - (b.r.doc === "internal" ? 0 : 1) : 0) || a.r.startEUR - b.r.startEUR)],
      soon: ["Через год", all.filter((e) => !e.ready && !e.fatal && e.months <= 12).sort((a, b) => a.months - b.months)],
      far: ["Позже", all.filter((e) => !e.ready && !e.fatal && e.months > 12).sort((a, b) => a.months - b.months)],
    };
    $("tabs").innerHTML = Object.entries(groups).map(([id, [name, list]]) =>
      `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}">${name}<sup>${list.length}</sup></button>`).join("");
    const list = groups[tab][1];
    const minor = readProfile().age < 18 ? `<p class="warn17"><b>Вам меньше 18.</b> Для выезда без родителей нужно нотариальное согласие одного из них, а снять жильё, открыть счёт или подписать договор за границей без взрослого почти невозможно. Большинство путей откроются с 18 — <a href="podgotovka.html">используйте время на подготовку</a>. Если дома небезопасно — <a href="bezopasnost.html#do18">что можно сделать до 18</a>.</p>` : "";
    if (!d.routes.length) { $("results").innerHTML = T.REBUILD; return; }
    const urg = p.urgent ? `<div class="urgent-box"><p><b>Срочный режим.</b> Показываем только то, куда можно выехать в любой день: без виз, приёмных кампаний и ожидания стипендий. ${p.zagran === "no" ? "Сначала — страны, куда пускают по внутреннему паспорту. " : ""}Перед выездом проверьте, нет ли у вас ограничений на выезд из России, например из-за долгов у приставов, — это видно на Госуслугах.</p>
      <p><a class="btn2 hot" href="srochno.html">Куда уехать завтра и что взять →</a> <a class="btn2" href="bezopasnost.html">Если дома небезопасно: подготовка и помощь →</a></p></div>` : "";
    $("results").innerHTML = minor + urg + (list.length
      ? T.board(d, list) + (tab === "now" ? almost(all, groups) : "")
      : emptyState(d, groups, all));
  }

  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

  // «Почти хватает»: пути, где не хватает только денег, и немного
  function almost(all, groups) {
    const p = readProfile();
    // Только то, куда можно выехать в любой момент: без приёмных кампаний и стипендий
    const NOW = ["live", "nomad", "work", "volunteer"];
    const near = all.filter((e) => NOW.includes(e.r.type) && !e.ready && !e.fatal && e.g.filter((x) => !x.soft).length === 1 && e.r.startEUR - p.savings > 0 && e.r.startEUR - p.savings <= 1000)
      .sort((a, b) => a.r.startEUR - b.r.startEUR).slice(0, 4);
    if (!near.length) return "";
    const go = later(groups);
    return `<div class="almost"><p><b>Почти хватает.</b> Не хватает только денег, и немного:</p>
      <ul>${near.map((e) => `<li>${T.flag(e.r.cc)}<b>${esc(T.country(cached, e.r.cc)?.name || "")}:</b> <a href="strana.html?c=${esc(e.r.cc)}">${esc(e.r.title)}</a> — ещё ${(e.r.startEUR - p.savings).toLocaleString("ru-RU")} €${!p.ground && canLand(T.country(cached, e.r.cc), p) ? ` · <button type="button" class="linkish" data-ground>посчитать по земле</button>` : e.r.byLand ? " · уже по земле" : ""}</li>`).join("")}</ul>
      ${go ? `<p><button type="button" class="btn2" data-go="${go}">${go === "soon" ? "Все пути на ближайший год" : "Все остальные пути"}</button></p>` : ""}</div>`;
  }

  // Куда ведёт кнопка «остальные пути»: только в непустую вкладку
  const later = (groups) => ["soon", "far"].find((k) => groups[k][1].length) || "";

  // Пустая вкладка: показываем ближайшие пути и чего им не хватает
  function emptyState(d, groups, all) {
    const p = readProfile();
    const near = all.filter((e) => !e.ready && !e.fatal).sort((a, b) => a.months - b.months || a.r.startEUR - b.r.startEUR).slice(0, 4);
    if (!near.length && groups.now[1].length) return `<div class="empty"><p>Здесь пусто: всё, что вам подходит, доступно уже сейчас.</p><p><button type="button" class="btn2" data-go="now">Показать эти пути</button></p></div>`;
    if (!near.length) return `<div class="empty"><p>По этим ответам совпадений нет. Попробуйте выбрать «всё подряд» в поле «Что ищу» или проверьте возраст.</p><p><button type="button" class="btn2" id="reset">Сбросить ответы</button></p></div>`;
    const landHelps = !p.ground && p.zagran !== "no" && d.countries.some((c) => canLand(c, p));
    const go = later(groups);
    return `<p class="near-h"><b>Прямо сейчас чуть-чуть не хватает. Ближе всего:</b>${landHelps ? ` <button type="button" class="linkish" data-ground>посчитать дорогу по земле</button>` : ""}</p>
      ${T.board(d, near)}
      <p>${go ? `<button type="button" class="btn2" data-go="${go}">Все пути на потом</button>` : ""} <button type="button" class="btn2 quiet" id="reset">Сбросить ответы</button></p>`;
  }
  // Сбрасываем всё: ответы, особые риски, вкладку и выбранный маршрут (его слушает route.js)
  function resetAll() {
    history.replaceState(null, "", location.pathname);
    $("form").reset();
    document.querySelectorAll("#risks input").forEach((i) => { i.checked = false; });
    tab = "now";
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

  $("results").addEventListener("click", (ev) => {
    if (ev.target.id === "reset") { resetAll(); return; }
    const go = ev.target.dataset?.go;
    if (go) { tab = go; render(cached); }
  });

  $("tabs").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-tab]");
    if (b) { tab = b.dataset.tab; render(cached); }
  });
  let cached = null;
  $("share").addEventListener("click", () => {
    toHash();
    navigator.clipboard?.writeText(location.href).then(
      () => { $("share-note").textContent = "Ссылка скопирована. Её можно отправить кому угодно."; },
      () => { $("share-note").textContent = "Скопируйте адрес из строки браузера."; });
  });

  data().then((d) => {
    cached = d;
    const rq = (new URLSearchParams(location.hash.slice(1)).get("r") || "").split(".");
    $("risks").innerHTML = T.riskChips(d, rq);
    const nc = new Set(d.routes.map((r) => r.cc).filter((c) => c !== "eu")).size;
    $("stats").innerHTML = !d.routes.length ? ["база обновляется: добавляем только проверенное", `обновлено <b>${date(d.meta.updated)}</b>`].map((x) => `<li>${x}</li>`).join("") : [`<a href="istochniki.html"><b>${d.routes.length}</b> ${plural(d.routes.length, "путь", "пути", "путей")} с источниками</a>`, `<b>${nc}</b> ${plural(nc, "страна", "страны", "стран")}${d.routes.some((r) => r.cc === "eu") ? " и ЕС" : ""}`, "база пополняется: только проверенное", `проверено <b>${date(d.meta.updated)}</b>`].map((x) => `<li>${x}</li>`).join("");
    const upd = () => { render(d); toHash(); links(); };
    document.querySelector(".quick-sum").addEventListener("click", (ev) => {
      const b = ev.target.closest("button[data-sum]");
      if (!b) return;
      $("savings").value = b.dataset.sum;
      upd();
    });
    const links = () => {
      document.querySelectorAll('a[href="raschet.html"], a[href^="raschet.html#sav"]').forEach((l) => { l.href = `raschet.html#sav=${encodeURIComponent($("savings").value)}${$("ground").checked ? "&way=ground" : ""}`; });
      // В конструктор уходят пути, которые подходят сейчас: первый — во вход, работа и учёба — в «дальше»
      const ok = all().filter((e) => e.ready).map((e) => e.r.id);
      $("to-builder").href = "marshrut.html" + (ok.length ? "#add=" + ok.slice(0, 3).join(".") : "");
      $("tg").href = "https://t.me/share/url?" + new URLSearchParams({ url: location.href, text: "Посмотри, куда можно законно уехать без денег и связей. Подбор на Трамплине" });
    };
    const all = () => { const p = readProfile(); return d.routes.map((r) => evaluate(byLand(d, { ...r, doc: T.country(d, r.cc)?.doc || "foreign" }, p), p)); };
    links();
    $("form").addEventListener("input", upd);
    $("form").addEventListener("change", upd);
    // «посчитать по земле» в блоке «Почти хватает» включает переключатель и пересчитывает подбор
    $("results").addEventListener("click", (ev) => {
      if (!ev.target.closest("[data-ground]")) return;
      $("ground").checked = true;
      $("form").dispatchEvent(new Event("change"));
    });
    render(d);
  }).catch((err) => {
    $("results").innerHTML = `<p class="empty">Не удалось загрузить данные. Откройте сайт через веб-сервер, а не как файл.</p>`;
    console.error(err);
  });
  $("buddy").innerHTML = T.companions("Общий чат для всех, кто собирается уезжать: в любую страну, учиться, волонтёрить или просто жить.");
}
