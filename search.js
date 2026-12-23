"use strict";
// Быстрый поиск по сайту: всё ищется в браузере, запрос никуда не отправляется.
{
  const { esc, data } = window.T;
  const PAGES = [
    ["podbor.html", "Собрать маршрут", "подбор план путь возраст деньги сбережения загранпаспорт английский"],
    ["marshrut.html", "Сравнить планы", "два плана сравнение"],
    ["strany.html", "Все страны", "куда уехать без визы список стран"],
    ["sravnit.html", "Сравнить страны рядом", "сравнение стран"],
    ["vezd.html#closed", "Куда не пускают граждан РФ", "закрыто отказ шенген латвия литва эстония польша финляндия"],
    ["raschet.html", "Сколько стоит переезд", "калькулятор деньги денег бюджет билет хостел накопить сумма"],
    ["s-nulya.html", "Если сейчас 0 ₽", "нет денег ноль рублей накопить заработать первые деньги"],
    ["vezd.html#v-no", "Почему отказывают в визе", "отказ виза причины"],
    ["podgotovka.html", "План подготовки", "чек-лист документы паспорт загранпаспорт апостиль доверенность справка копии сим-карта банк карта"],
    ["srochno.html", "Нужно уехать срочно", "срочно сегодня завтра без визы поезд граница верхний ларс"],
    ["bezopasnost.html", "Если дома небезопасно", "насилие семья опасно уйти из дома 112 шелтер"],
    ["bezopasnost.html#pomosh", "Кто помогает бесплатно", "фонд правозащитники юрист адвокат помощь организации"],
    ["bezopasnost.html#sledy", "Как не оставить следов", "история браузера телефон слежка приватность"],
    ["bezopasnost.html#riski", "Армия, преследование, ЛГБТ+", "призыв военкомат повестка мобилизация армия выезд запрет уголовное дело экстремизм лгбт"],
    ["bezopasnost.html#do18", "Если вам меньше 18", "несовершеннолетний согласие родителей нотариус 17 лет"],
    ["zhilyo.html", "Где жить дёшево", "жильё хостел комната аренда обмен трудом workaway волонтёрство"],
    ["zhilyo.html#v-puti", "Если живёте в дороге", "кочевая жизнь автостоп рюкзак"],
    ["zhilyo.html#if-wrong", "Если что-то пошло не так", "обман украли деньги потерял паспорт консульство"],
    ["shablony.html", "Шаблоны писем", "письмо хостел университет мотивационное"],
    ["istochniki.html", "Источники", "официальные сайты проверка"],
    ["o-proekte.html#privatnost", "Ваши данные и безопасность сайта", "приватность трекеры cookies логи почта данные"],
    ["o-proekte.html", "О проекте", "кто мы словарь"],
  ];
  const CITIES = { am: "Ереван Гюмри Ванадзор", ge: "Тбилиси Батуми Кутаиси", rs: "Белград Нови-Сад Ниш", fr: "Париж Марсель Лион", tr: "Стамбул Анкара Анталья", kz: "Алматы Астана", kg: "Бишкек", uz: "Ташкент Самарканд", me: "Подгорица Будва Бар", ae: "Дубай Абу-Даби", th: "Бангкок Пхукет", ar: "Буэнос-Айрес", br: "Рио-де-Жанейро Сан-Паулу", py: "Асунсьон", uy: "Монтевидео", cl: "Сантьяго", pe: "Лима", bo: "Ла-Пас", ec: "Кито", co: "Богота Медельин", mx: "Мехико", cu: "Гавана", do: "Доминиканская Республика Санто-Доминго Пунта-Кана", ve: "Каракас", vn: "Ханой Хошимин Нячанг Дананг", ba: "Сараево", lv: "Рига", lt: "Вильнюс", ee: "Таллин", pl: "Варшава", fi: "Хельсинки", de: "Берлин", cz: "Прага" };
  const TOPIC = { 1: "армия призыв военкомат повестка мобилизация отказ от службы", 2: "преследование уголовное дело политика обыск суд", 3: "лгбт квир", study: "учёба вуз университет стипендия" };
  const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е");
  let index = null;
  async function build() {
    if (index) return index;
    const d = await data();
    index = PAGES.map(([href, title, kw]) => ({ href, title, sub: "Раздел", text: title + " " + kw }));
    for (const c of d.countries) index.push({ href: `strana.html?c=${c.cc}`, title: c.name, sub: c.entry, text: `${c.name} ${c.entry} ${c.about || ""} ${CITIES[c.cc] || ""}` });
    for (const x of d.visaFree?.list || []) index.push({ href: "vezd.html#bez-vizy", title: x.name, sub: `Без визы: ${x.term}`, text: `${x.name} без визы ${x.term} ${x.note}` });
    for (const r of d.routes) index.push({ href: `strana.html?c=${r.cc}`, title: r.title, sub: r.country, text: `${r.title} ${r.country} ${r.visaNote || ""} ${CITIES[r.cc] || ""}` });
    for (const o of d.orgs || []) index.push({ href: "bezopasnost.html#pomosh", title: o.name, sub: "Кто помогает", text: `${o.name} ${o.what} ${o.for.map((f) => TOPIC[f] || "").join(" ")}` });
    for (const h of d.housing || []) index.push({ href: "zhilyo.html", title: h.title, sub: "Где жить", text: `${h.title} ${h.who} ${h.how}` });
    for (const [k, v] of Object.entries(d.glossary || {})) index.push({ href: "o-proekte.html#glossary", title: k, sub: "Словарь", text: `${k} ${v}` });
    for (const l of d.templates?.letters || []) index.push({ href: `shablony.html#tpl-${l.id}`, title: l.title, sub: "Шаблон письма", text: l.title });
    for (const x of index) x.n = norm(x.text), x.t = norm(x.title);
    return index;
  }
  function find(q) {
    const words = norm(q).split(/\s+/).filter(Boolean).map((w) => w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w.length === 4 ? w.slice(0, 3) : w);
    if (!words.length) return [];
    return index.map((x) => {
      if (!words.every((w) => x.n.includes(w))) return null;
      return [x, words.reduce((s, w) => s + (x.t.includes(w) ? 3 : 1), 0) + (x.sub === "Раздел" ? 1 : 0)];
    }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 12).map((a) => a[0]);
  }

  document.body.insertAdjacentHTML("beforeend", `
    <dialog id="sdlg" class="sdlg" aria-label="Поиск по сайту">
      <form method="dialog" class="sdlg-f" role="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input id="sq" type="search" placeholder="Военкомат, доверенность, Ереван…" autocomplete="off" aria-label="Что ищете">
        <button class="sdlg-x" value="close" aria-label="Закрыть поиск">×</button>
      </form>
      <ul id="sres" class="sres"></ul>
      <p class="sdlg-n">Поиск работает прямо в браузере: запрос никуда не отправляется.</p>
    </dialog>`);
  const dlg = document.getElementById("sdlg"), q = document.getElementById("sq"), res = document.getElementById("sres");
  let sel = 0;
  const draw = () => {
    const list = find(q.value);
    sel = 0;
    res.innerHTML = q.value.trim() && !list.length
      ? `<li class="sres-e">Ничего не нашли. Попробуйте другое слово или <a href="podbor.html">соберите маршрут</a>.</li>`
      : list.map((x, i) => `<li><a href="${esc(x.href)}"${i === 0 ? ' class="on"' : ""}><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></a></li>`).join("");
  };
  const open = async () => {
    dlg.showModal(); q.focus(); q.select();
    await build(); draw();
  };
  q.addEventListener("input", () => index && draw());
  q.addEventListener("keydown", (e) => {
    const a = [...res.querySelectorAll("a")];
    if (!a.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      a[sel]?.classList.remove("on");
      sel = (sel + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length;
      a[sel].classList.add("on"); a[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); location.href = a[sel].href; }
  });
  res.addEventListener("click", (e) => { if (e.target.closest("a")) dlg.close(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  document.getElementById("sbtn")?.addEventListener("click", open);
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === "k" || e.key === "л") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open(); }
    else if (e.key === "/" && !typing && !dlg.open) { e.preventDefault(); open(); }
  });
}
