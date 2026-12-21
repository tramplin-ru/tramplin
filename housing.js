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
    tabs();
  });

  // Вкладки: на экране один раздел. Якоря вроде #if-wrong открывают свою вкладку.
  function tabs() {
    const bar = $("ztabs"), panels = [...document.querySelectorAll(".zt-p")];
    const show = (id, scroll) => {
      panels.forEach((p) => { p.hidden = p.id !== id; });
      bar.querySelectorAll("[data-p]").forEach((b) => b.setAttribute("aria-selected", b.dataset.p === id));
      if (scroll) bar.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    const fromHash = () => {
      const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const p = el && (el.classList.contains("zt-p") ? el : el.closest(".zt-p"));
      if (!p) return;
      show(p.id);
      requestAnimationFrame(() => (p === el ? bar : el).scrollIntoView({ block: "start" }));
    };
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]"); if (!b) return;
      show(b.dataset.p, true);
      history.replaceState(null, "", "#" + b.dataset.p);
    });
    bar.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const bs = [...bar.querySelectorAll("[data-p]")], i = bs.indexOf(document.activeElement);
      const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
      n.focus(); n.click();
    });
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }
}
