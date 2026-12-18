"use strict";
{
  const { $, esc, data, STATUS } = window.T;
  data().then((d) => {
    const count = (cc) => d.routes.filter((r) => r.cc === cc).length;
    const order = { open: 0, restricted: 1, unknown: 2, closed: 3 };
    const list = [...d.countries].sort((a, b) => order[a.status] - order[b.status] || count(b.cc) - count(a.cc));
    const draw = () => {
      const st = document.querySelector("input[name=st]:checked").value;
      $("countries").innerHTML = list
        .filter((c) => st === "all" || c.status === st || (st === "restricted" && c.status === "unknown"))
        .map((c) => `
        <a class="tile ${esc(c.status)}" href="strana.html?c=${esc(c.cc)}">
          <span class="flag" aria-hidden="true">${esc(c.flag)}</span>
          <b>${esc(c.name)}</b>
          <span class="st">${STATUS[c.status]}</span>
          <span class="meta">${count(c.cc) ? `${count(c.cc)} ${count(c.cc) === 1 ? "путь" : count(c.cc) < 5 ? "пути" : "путей"}` : "путей нет"} · ${esc(c.living)}</span>
          <span class="entry">${esc(c.entry)}</span>
        </a>`).join("");
    };
    $("status-filter").addEventListener("change", draw);
    draw();
  });
}
