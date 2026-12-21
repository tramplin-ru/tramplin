"use strict";
// Разделы «Если живёте в дороге» и «Если всё пошло не так» (страница «Где жить»)
{
  const { $, esc, data } = window.T;
  const put = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  data().then((d) => {
    const n = d.nomad;
    const li = (a) => a.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    const ul = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    if ($("n-who")) $("n-who").textContent = n.who;
    put("n-host", ul(n.host));
    put("n-days", ul(n.days));
    put("n-budget", n.budget.map(([t, x]) => `<div class="n-row"><b>${esc(t)}</b><span>${esc(x)}</span></div>`).join(""));
    if ($("n-budget-note")) $("n-budget-note").textContent = n.budgetNote;
    put("n-pack", ul(n.pack));
    put("n-planb", n.planB.map((x) => `<li>${esc(x)}</li>`).join(""));
    put("n-wrong", li(d.ifWrong));
  });
}
