"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    $("housing").innerHTML = d.housing.map((h) => `
      <article class="card home">
        <div class="head"><p class="where">${esc(h.who)}</p><span class="sticker">${esc(h.price)}</span></div>
        <h3>${esc(h.title)}</h3>
        <div class="pc">
          <div><b>Плюсы</b><ul>${h.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div><b>Минусы</b><ul>${h.cons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        </div>
        <details>
          <summary>Где искать и на что смотреть</summary>
          <ul>${h.examples.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <p><b>Риски:</b> ${esc(h.risk)}</p>
        </details>
      </article>`).join("");
  });
}
