"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    $("closed-list").innerHTML = d.countries.filter((c) => c.status === "closed").map((c) =>
      `<li><a href="strana.html?c=${esc(c.cc)}"><b>${esc(c.flag)} ${esc(c.name)}</b></a>${esc(c.entry)}</li>`).join("");
  });
}
