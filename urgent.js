"use strict";
{
  const { $, esc, data, flag, country } = window.T;
  data().then((d) => {
    const u = d.urgent;
    $("u-intro").textContent = u.intro;
    $("u-places").innerHTML = u.places.map((p) => {
      const linked = country(d, p.cc);
      const name = `${flag(p.cc)}${esc(p.name)}`;
      return `
      <article class="card urgent">
        <h3 class="uname">${linked ? `<a href="strana.html?c=${esc(p.cc)}">${name}</a>` : name}</h3>
        <p class="badges"><span class="${p.doc.startsWith("Хватит") ? "ok" : ""}">${esc(p.doc)}</span><span>${esc(p.stay)}</span></p>
        <p><b>Как добраться.</b> ${esc(p.how)}</p>
        <p class="line">${esc(p.first)}</p>
      </article>`;
    }).join("");
    $("u-check").innerHTML = u.checklist.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
  });
}
