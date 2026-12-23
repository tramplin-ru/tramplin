"use strict";
{
  const { $, esc, data, plan } = window.T;
  data().then((d) => {
    const p = d.prep;
    $("phases").innerHTML = p.phases.map((f) => `<section class="phase"><h2>${esc(f.title)}</h2>${plan(f.id, f.steps, "Шаги")}</section>`).join("") + `<p class="small ph-note">Отметки сохраняются только в ссылке. Чтобы вернуться к ним, добавьте страницу в закладки или <a href="#" class="plan-copy">скопируйте ссылку</a>.</p>`;
    const li = (a) => a.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("parents").innerHTML = li(p.parents);
    $("poa").innerHTML = li(p.poa);
    $("life").innerHTML = li(p.life);
    $("adult").innerHTML = li(p.adult);
    $("income").innerHTML = p.income.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("redflags").innerHTML = p.redFlags.map((x) => `<li>${esc(x)}</li>`).join("");
    T.tabs("pptabs");
  });
}
