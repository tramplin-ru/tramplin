"use strict";
{
  const { $, esc, data, flag } = window.T;
  data().then((d) => {
    $("closed-list").innerHTML = d.countries.filter((c) => c.status === "closed").map((c) =>
      `<li><a href="strana.html?c=${esc(c.cc)}"><b>${flag(c.cc)}${esc(c.name)}</b></a>${esc(c.entry)}</li>`).join("");
  });
}
