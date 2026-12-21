"use strict";
{
  const { $, esc, data, plan } = window.T;
  data().then((d) => {
    const s = d.safeExit;
    $("s-help").innerHTML = s.help.map((h) => `<div><p>${esc(h.who)}</p><b>${h.tel ? `<a href="tel:${esc(h.tel.replace(/[^\d+]/g, ""))}">${esc(h.tel)}</a>` : esc(h.name)}</b><p>${esc(h.note)}${h.url ? ` <a href="${esc(h.url)}" rel="noopener noreferrer" target="_blank">${esc(h.urlTitle || "сайт")}</a>` : ""}</p></div>`).join("");
    const li = (a) => a.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("s-trace").innerHTML = li(s.trace);
    $("s-minor").innerHTML = li(s.minor);
    $("s-lists").innerHTML = s.lists.map((l) => `<section class="phase"><h2>${esc(l.title)}</h2>${l.intro ? `<p>${esc(l.intro)}</p>` : ""}${plan(l.id, l.steps, "Чек-лист")}</section>`).join("");
  });
}
