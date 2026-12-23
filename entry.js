"use strict";
// Въезд: страны без визы, запреты, причины отказа
{
  const { $, esc, data, flag, army } = window.T;
  data().then((d) => {
    const shut = (c) => c.status === "closed" || (c.status === "restricted" && !d.routes.some((r) => r.cc === c.cc));
    // Закрытые страны: одна строка на каждую причину
    const shutList = (cs) => [...new Set(cs.map((c) => c.entry))].map((why) => `<p><span>${esc(why)}</span>${cs.filter((c) => c.entry === why).map((c) => `<a href="strana.html?c=${esc(c.cc)}">${flag(c.cc)}${esc(c.name)}</a>`).join("")}</p>`).join("");
    const mark = (cc) => { const a = army(d, cc); return a ? `<span class="arm">Призывнику: <b class="risk ${a.cls}">${a.word}</b></span>` : ""; };
    $("vf").innerHTML = (d.visaFree?.list || []).map((x) => `<li>${flag(x.cc)}<div><b>${esc(x.name)}</b> <span>${esc(x.term)}${x.internal ? " · по паспорту РФ" : ""}</span>${mark(x.cc)}<small>${esc(x.note)} <a href="${esc(x.url)}" rel="noopener noreferrer" target="_blank">Источник</a></small></div></li>`).join("");
    $("closed").innerHTML = shutList(d.countries.filter(shut));
    $("refusals").innerHTML = d.visaRefusals.map((x) => `<li>${esc(x)}</li>`).join("");
    T.tabs("vtabs");
  });
}
