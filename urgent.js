"use strict";
{
  const { $, esc, data, flag, country } = window.T;
  data().then((d) => {
    const u = d.urgent;
    $("u-intro").textContent = u.intro;
    $("u-places").innerHTML = u.places.map((p) => {
      const name = `${flag(p.cc)}${esc(p.name)}`;
      return `
      <div class="urow">
        <span class="u-n">${country(d, p.cc) ? `<a href="strana.html?c=${esc(p.cc)}">${name}</a>` : name}</span>
        <span class="u-d"><b class="${p.doc.startsWith("Хватит") ? "ok" : ""}">${esc(p.doc)}</b><small>${esc(p.stay)}</small></span>
        <span class="u-h">${esc(p.how)} <small>${esc(p.first)}</small></span>
      </div>`;
    }).join("");
    $("u-check").innerHTML = u.checklist.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
  });
}
