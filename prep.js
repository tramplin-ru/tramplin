"use strict";
{
  const { $, esc, data, plan } = window.T;
  data().then((d) => {
    const p = d.prep;
    $("phases").innerHTML = p.phases.map((f) => `<section class="phase"><h2>${esc(f.title)}</h2>${plan(f.id, f.steps, "Шаги")}</section>`).join("");
    $("income").innerHTML = p.income.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("redflags").innerHTML = p.redFlags.map((x) => `<li>${esc(x)}</li>`).join("");
  });
}
