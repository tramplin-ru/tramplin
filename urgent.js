"use strict";
{
  const { $, esc, data, flag, country, gloss, plan } = window.T;
  data().then((d) => {
    const u = d.urgent;
    $("u-intro").textContent = u.intro;
    $("u-places").innerHTML = u.places.length ? "" : T.REBUILD;
    if (u.places.length) $("u-places").innerHTML = u.places.map((p) => {
      const name = `${flag(p.cc)}${esc(p.name)}`;
      return `
      <div class="urow">
        <span class="u-n">${country(d, p.cc) ? `<a href="strana.html?c=${esc(p.cc)}">${name}</a>` : name}</span>
        <span class="u-d"><b class="${p.doc.startsWith("Хватит") ? "ok" : ""}">${esc(p.doc)}</b><small>${esc(p.stay)}</small></span>
        <span class="u-h">${esc(p.how)} <small>${esc(p.first)}</small>${country(d, p.cc)?.groundEUR ? `<small><b>Без самолёта, от ~${country(d, p.cc).groundEUR} €:</b> ${esc(country(d, p.cc).groundNote)}.</small>` : ""}${country(d, p.cc) ? `<a class="u-go" href="strana.html?c=${esc(p.cc)}">Жильё, пути и чаты</a>${country(d, p.cc).flightEUR ? ` <a class="u-go" href="raschet.html?c=${esc(p.cc)}">Посчитать переезд</a>` : ""}` : ""}</span>
      </div>`;
    }).join("");
    $("u-check").innerHTML = plan("u", u.checklist, "Чек-лист");
    $("u-fail").innerHTML = u.ifFail.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("buddy").innerHTML = T.companions("Если всё срочно, быстрее спросить у тех, кто недавно ехал тем же путём.");
    T.tabs("utabs");
});
}
