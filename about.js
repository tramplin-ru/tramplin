"use strict";
{
  const { $, esc, data, flag } = window.T;
  data().then((d) => {
    const li = (c) => `<li><a href="strana.html?c=${esc(c.cc)}"><b>${flag(c.cc)}${esc(c.name)}</b></a>${esc(c.entry)}</li>`;
    $("closed-list").innerHTML = d.countries.filter((c) => c.status === "closed").map(li).join("");
    $("limited-list").innerHTML = d.countries.filter((c) => c.status === "restricted").map(li).join("");
  });
}
