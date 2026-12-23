"use strict";
{
  const { $, esc, eur, data, flag, army } = window.T;
  data().then((d) => {
    const list = d.countries.filter((c) => c.status !== "closed" && c.livingEUR);
    const q = new URLSearchParams(location.search);
    let chosen = [...new Set((q.get("c") || (matchMedia("(max-width: 700px)").matches ? "am,ge" : "am,ge,rs")).split(","))].filter((cc) => list.some((c) => c.cc === cc)).slice(0, 3);
    const byCc = (cc) => list.find((c) => c.cc === cc);
    const move = (c) => c.flightEUR + c.hostelEUR * 7 + 105 + c.docsEUR + c.rentEUR + Math.max(c.livingEUR * 3, c.proofEUR || 0);
    const ROWS = [
      ["Въезд", (c) => esc(c.entry)],
      ["Без визы", (c) => c.visaFreeText ? esc(c.visaFreeText) : c.visaFreeDays >= 365 ? "год" : c.visaFreeDays ? `${c.visaFreeDays} дн.` : "нужна виза"],
      ["Паспорт", (c) => c.doc === "internal" ? "хватит внутреннего" : "нужен загранпаспорт"],
      ["Призывнику", (c) => { const a = army(d, c.cc); return a ? `<span class="risk ${a.cls}">${a.word}</span>` : "—"; }],
      ["Жизнь в месяц", (c) => "~" + eur(c.livingEUR)],
      ["Комната", (c) => "от " + eur(c.rentEUR)],
      ["Переезд и 3 месяца жизни", (c) => c.flightEUR ? `~${eur(move(c))}${c.proofEUR ? "<small>с блокированным счётом для визы</small>" : ""}` : "—"],
      ...(list.some((c) => c.studyNote) ? [["Учёба", (c) => esc(c.studyNote || "—")]] : []),
      ["Путей в базе", (c) => String(d.routes.filter((r) => r.cc === c.cc).length)],
      ["Самый дешёвый старт", (c) => { const r = d.routes.filter((x) => x.cc === c.cc).sort((a, b) => a.startEUR - b.startEUR)[0]; return r ? `~${eur(r.startEUR)}<small>${esc(r.title)}</small>` : "—"; }],
    ];
    if (!chosen.length) chosen = ["am", "ge"].filter(byCc);
    const REGIONS = [["near", "Поближе"], ["eu", "Европа по визе"], ["asia", "Азия"], ["latam", "Латинская Америка"]];
    let slot = null; // какую страну сейчас меняют: список открыт под кнопками
    const draw = () => {
      if (!list.length) { $("cmp").innerHTML = T.REBUILD; $("cmp-pick").innerHTML = ""; return; }
      $("cmp-pick").innerHTML = chosen.map((cc, i) => { const c = byCc(cc); return `<span class="cmp-sl"><button type="button" data-i="${i}" aria-expanded="${slot === i}" aria-controls="cmp-pop" aria-label="${esc(c.name)}: заменить">${flag(cc)}${esc(c.name)}</button>${chosen.length > 1 ? `<button type="button" data-x="${i}" aria-label="Убрать: ${esc(c.name)}">×</button>` : ""}</span>`; }).join("")
        + (chosen.length < 3 ? `<span class="cmp-sl"><button type="button" data-i="${chosen.length}" aria-expanded="${slot === chosen.length}" aria-controls="cmp-pop">+ Добавить страну</button></span>` : "");
      $("cmp-pop").hidden = slot === null;
      $("cmp-pop").innerHTML = slot === null ? "" : REGIONS.map(([id, name]) => {
        const cs = list.filter((c) => (c.region || "near") === id && !chosen.includes(c.cc));
        return cs.length ? `<h3>${name}</h3><div class="chips flags">${cs.map((c) => `<button type="button" data-cc="${esc(c.cc)}">${flag(c.cc)}${esc(c.name)}</button>`).join("")}</div>` : "";
      }).join("");
      const cs = chosen.map(byCc);
      $("cmp").style.setProperty("--n", cs.length);
      $("cmp").innerHTML = cs.length ? `
        <div class="cmp-row cmp-h"><span></span>${cs.map((c) => `<a href="strana.html?c=${esc(c.cc)}">${flag(c.cc)}${esc(c.name)}</a>`).join("")}</div>
        ${ROWS.map(([t, f]) => `<div class="cmp-row"><span>${t}</span>${cs.map((c) => `<b data-c="${esc(c.name)}">${f(c)}</b>`).join("")}</div>`).join("")}` : "";
      history.replaceState(null, "", `?c=${chosen.join(",")}${location.hash}`);
    };
    const focus = (i) => $("cmp-pick").querySelector(`[data-i="${i}"]`)?.focus({ preventScroll: true });
    $("cmp-pick").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.x) { chosen.splice(+b.dataset.x, 1); slot = null; draw(); focus(0); return; }
      const i = +b.dataset.i;
      slot = slot === i ? null : i; draw(); focus(i);
    });
    $("cmp-pop").addEventListener("click", (e) => {
      const b = e.target.closest("[data-cc]"); if (!b) return;
      const i = slot; chosen[i] = b.dataset.cc; slot = null; draw(); focus(i);
    });
    draw();
  });
}
