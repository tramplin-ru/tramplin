"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    $("housing").innerHTML = d.housing.map((h) => `
      <details class="row">
        <summary>
          <span class="r-t"><b>${esc(h.title)}</b><small>${esc(h.who)}</small></span>
          <span class="st plain">${esc(h.price)}</span>
        </summary>
        <div class="r-body">
          <p><b>Плюсы:</b> ${h.pros.map(esc).join("; ")}.</p>
          <p><b>Минусы:</b> ${h.cons.map(esc).join("; ")}.</p>
          <p><b>Где искать:</b> ${h.examples.map(esc).join("; ")}.</p>
          <p><b>Риски:</b> ${esc(h.risk)}</p>
        </div>
      </details>`).join("");
  });
}
