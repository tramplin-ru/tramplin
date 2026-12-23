"use strict";
{
  const { $, esc, data, flag } = window.T;
  data().then((d) => {
    $("legal").textContent = d.meta.legalNote;
    const li = (c) => `<li><a href="strana.html?c=${esc(c.cc)}"><b>${flag(c.cc)}${esc(c.name)}</b></a>${esc(c.entry)}</li>`;
    if ($("closed-list")) $("closed-list").innerHTML = d.countries.filter((c) => c.status === "closed").map(li).join("");
    $("glossary").innerHTML = Object.entries(d.glossary).map(([t, x]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join("");
    if ($("limited-list")) $("limited-list").innerHTML = d.countries.filter((c) => c.status === "restricted").map(li).join("");
    T.tabs("otabs");
  });
}
