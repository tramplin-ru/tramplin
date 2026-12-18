"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    const n = d.nomad;
    const li = (a) => a.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    const ul = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    $("n-who").textContent = n.who;
    $("n-ways").innerHTML = li(n.ways);
    $("n-host").innerHTML = ul(n.host);
    $("n-days").innerHTML = ul(n.days);
    $("n-budget").innerHTML = n.budget.map(([t, x]) => `<div class="n-row"><b>${esc(t)}</b><span>${esc(x)}</span></div>`).join("");
    $("n-budget-note").textContent = n.budgetNote;
    $("n-pack").innerHTML = ul(n.pack);
    $("n-planb").innerHTML = n.planB.map((x) => `<li>${esc(x)}</li>`).join("");
    $("buddy").innerHTML = T.companions("В пути проще с теми, кто едет туда же: делить хостел, дорогу и советы по хостам.");
    $("n-wrong").innerHTML = li(d.ifWrong);
  });
}
