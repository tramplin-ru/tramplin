"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    const row = (h) => `
      <details class="row hrow">
        <summary>
          <span class="r-t"><b>${esc(h.title)}</b><small>${esc(h.who)}</small></span>
          <span class="h-term">${esc(h.termText)}<small>${esc(h.ease)}</small></span>
          <span class="h-price">${h.free ? `<mark>0 €</mark><small>${esc(h.price.replace(/^0 €\s*/, ""))}</small>` : esc(h.price)}</span>
        </summary>
        <div class="r-body hbody">
          <div>
            <p class="h-how">${esc(h.how)}</p>
            ${h.links.length ? `<p><b>Где искать:</b> ${h.links.map((l) => `<a href="${esc(l.url)}" rel="noopener noreferrer" target="_blank">${esc(l.title)}</a>`).join(", ")}</p>` : ""}
            <p class="small">${h.examples.map(esc).join(" · ")}</p>
          </div>
          <div class="pc">
            <div><b>Плюсы</b><ul>${h.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
            <div><b>Минусы</b><ul>${h.cons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          </div>
          ${h.calc ? `<p><a class="u-go" href="${esc(h.calc)}">Посчитать дорогу и запас на старт →</a></p>` : ""}
          ${h.risk && h.risk !== "Нет" ? `<p class="h-warn"><b>Осторожно.</b> ${esc(h.risk)}</p>` : ""}
        </div>
      </details>`;
    const draw = () => {
      const f = document.querySelector("input[name=hf]:checked").value;
      const list = d.housing.filter((h) => f === "all" || (f === "free" ? h.free : h.term === f));
      $("housing").innerHTML = list.map(row).join("");
    };
    $("hf").addEventListener("change", draw);
    $("buddy").innerHTML = T.companions("Снимать комнату вдвоём почти в два раза дешевле.") + `<h3>Как проверить соседа или попутчика</h3><ul class="checks">${d.buddyCheck.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    $("safety").innerHTML = d.safety.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("hitch").innerHTML = d.hitchhike.map((x) => `<li>${esc(x)}</li>`).join("");
    $("cheap").innerHTML = d.cheapLife.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("scams").innerHTML = d.scams.map((s) => `<li>${esc(s)}</li>`).join("");
    draw();
    T.tabs("ztabs");
  });

}
