"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    if (d.zeroPlan) $("zero-plan").innerHTML = T.plan("z", d.zeroPlan, "План на 8 недель");
    $("saveup").innerHTML = d.saveUp.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    T.tabs("ztabs0");
  });
}
