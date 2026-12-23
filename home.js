"use strict";
// Главная: «С чего начать», «Кто помогает», «Поделиться сайтом»
{
  const { data, esc } = window.T;
  const go = () => document.getElementById("route").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const fire = (el) => el.dispatchEvent(new Event("change", { bubbles: true }));
  document.querySelectorAll(".sit-c[data-set]").forEach((b) => b.addEventListener("click", () => {
    const [k, v] = b.dataset.set.split("=");
    if (k === "risk") {
      const i = document.querySelector(`#risks input[value="${v}"]`);
      if (i && !i.checked) { i.checked = true; fire(i); }
    } else {
      const el = document.getElementById(k);
      if (el) { if (el.type === "checkbox") el.checked = true; else el.value = v; fire(el); el.dispatchEvent(new Event("input", { bubbles: true })); }
    }
    go();
  }));

  data().then((d) => {
    const orgs = d.orgs || [], box = document.getElementById("home-orgs"), bar = document.getElementById("org-f");
    const TOPICS = [["", "Все"], ["1", "Призыв"], ["2", "Преследование и эвакуация"], ["3", "ЛГБТК+"], ["study", "Учёба"]].filter(([k]) => !k || orgs.some((o) => o.for.includes(k)));
    const tag = Object.fromEntries(TOPICS);
    document.getElementById("org-foot").innerHTML = `<p class="org-all"><button type="button" class="btn2" id="org-more"></button><a class="btn2 quiet" href="bezopasnost.html#pomosh">Как писать им безопасно →</a><span class="small">${orgs.some((o) => o.agent) ? "* Внесены в реестр иностранных агентов в РФ. " : ""}Статусы проверены ${esc(d.meta?.orgsChecked?.split("-").reverse().join(".") || "")}.</span></p>`;
    const all = document.getElementById("org-more");
    let topic = "", full = false;
    const draw = () => {
      bar.innerHTML = TOPICS.map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${k === topic}">${t}</button>`).join("");
      const list = orgs.filter((o) => !topic || o.for.includes(topic)), cut = !full && list.length > 4;
      all.hidden = !cut; all.textContent = `Показать все организации (${orgs.length})`;
      box.innerHTML = (cut ? list.slice(0, 4) : list).map((o) => `
      <div class="org-c">
        <h3>${esc(o.name)}${o.agent ? "<sup>*</sup>" : ""}</h3>
        <p class="org-k">${o.for.map((k) => tag[k]).filter(Boolean).join(" · ")}</p>
        <p>${esc(o.what)}</p>
        ${o.note ? `<details><summary>Важно знать</summary><p>${esc(o.note)}</p></details>` : ""}
        ${o.url ? `<a class="org-l" href="${esc(o.url)}" rel="noopener noreferrer" target="_blank">${esc(o.urlTitle || "сайт")} ↗</a>` : `<a class="org-l" href="bezopasnost.html#pomosh">Как связаться →</a>`}
      </div>`).join("");
    };
    draw();
    all.addEventListener("click", () => { full = true; draw(); box.children[4]?.querySelector("a, summary")?.focus({ preventScroll: true }); });
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-t]"); if (!b) return;
      topic = b.dataset.t; draw();
      bar.querySelector(`[data-t="${topic}"]`).focus();
    });
    const sos = document.getElementById("home-sos"), help = d.safeExit?.help || [];
    if (sos && help.length) sos.innerHTML = `<p><b>Если опасность прямо сейчас:</b></p>` + help.map((h) => `<a class="sos-c" href="tel:${esc(String(h.tel).replace(/[^\d+]/g, ""))}"><b>${esc(h.tel)}</b><span>${esc(h.who)}</span></a>`).join("");
  });

  // Редкие ситуации открываются по кнопке
  document.getElementById("sit-more").addEventListener("click", (e) => {
    document.getElementById("sit-grid").classList.add("all");
    document.querySelector(".sit-x").focus();
    e.currentTarget.remove();
  });
  document.getElementById("share-site")?.addEventListener("click", async (e) => {
    const url = location.origin + location.pathname, b = e.currentTarget;
    try { if (navigator.share) await navigator.share({ title: "Трамплин", url }); else { await navigator.clipboard.writeText(url); b.textContent = "Ссылка скопирована"; } } catch {}
  });
}
