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
      if (el) { el.value = v; fire(el); el.dispatchEvent(new Event("input", { bubbles: true })); }
    }
    go();
  }));

  data().then((d) => {
    const an = document.getElementById("all-n"); if (an) an.textContent = `· ${d.routes.length} с условиями и источниками`;
    if (location.hash.includes("all")) document.querySelector(".all-d")?.setAttribute("open", "");
    const orgs = d.orgs || [];
    const box = document.getElementById("home-orgs");
    if (box) box.innerHTML = orgs.map((o) => `
      <div class="org-r">
        <h3>${esc(o.name)}${o.agent ? "<sup>*</sup>" : ""}</h3>
        <p>${esc(o.what)}${o.note ? ` <span class="small">${esc(o.note)}</span>` : ""}</p>
        ${o.url ? `<a href="${esc(o.url)}" rel="noopener noreferrer" target="_blank">${esc(o.urlTitle || "сайт")}</a>` : `<a href="bezopasnost.html#pomosh">подробнее</a>`}
      </div>`).join("") + `<p class="small org-foot">${orgs.some((o) => o.agent) ? "* Внесены в реестр иностранных агентов в РФ. " : ""}Статусы проверены ${esc(d.meta?.orgsChecked?.split("-").reverse().join(".") || "")}. <a href="bezopasnost.html#pomosh">Все организации и как писать им безопасно →</a></p>`;
    const sos = document.getElementById("home-sos"), help = d.safeExit?.help || [];
    if (sos && help.length) sos.innerHTML = `<p><b>Если опасность прямо сейчас:</b></p>` + help.map((h) => `<a class="sos-c" href="tel:${esc(String(h.tel).replace(/[^\d+]/g, ""))}"><b>${esc(h.tel)}</b><span>${esc(h.who)}</span></a>`).join("");
  });

  document.getElementById("share-site")?.addEventListener("click", async (e) => {
    const url = location.origin + location.pathname, b = e.currentTarget;
    try { if (navigator.share) await navigator.share({ title: "Трамплин", url }); else { await navigator.clipboard.writeText(url); b.textContent = "Ссылка скопирована"; } } catch {}
  });
}
