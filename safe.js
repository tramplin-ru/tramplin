"use strict";
{
  const { $, esc, data, plan } = window.T;
  data().then((d) => {
    const s = d.safeExit;
    $("s-help").innerHTML = s.help.map((h) => `<div><p>${esc(h.who)}</p><b>${h.tel ? `<a href="tel:${esc(h.tel.replace(/[^\d+]/g, ""))}">${esc(h.tel)}</a>` : esc(h.name)}</b><p>${esc(h.note)}${h.url ? ` <a href="${esc(h.url)}" rel="noopener noreferrer" target="_blank">${esc(h.urlTitle || "сайт")}</a>` : ""}</p></div>`).join("");
    const li = (a) => a.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join("");
    $("s-trace").innerHTML = li(s.trace);
    $("s-minor").innerHTML = li(s.minor);
    const L = T.LEVEL;
    // Страны с одинаковой оценкой и причиной — одной строкой, опасные сверху
    const ORDER = ["high", "mid", "low"];
    const rows = (k) => { const m = new Map(); for (const [cc, c] of Object.entries(k.countries || {})) { const id = c.level + c.text; m.has(id) ? m.get(id).ccs.push(cc) : m.set(id, { ccs: [cc], c }); } return [...m.values()].sort((a, b) => ORDER.indexOf(a.c.level) - ORDER.indexOf(b.c.level)); };
    $("s-risks").innerHTML = (d.risks || []).map((k) => `<section class="phase"><h3>${esc(k.label)}</h3>
      ${k.intro ? `<p>${esc(k.intro)}</p>` : ""}
      ${k.facts?.length ? `<ul class="tips">${li(k.facts)}</ul>` : ""}
      <table class="risk-tbl"><thead><tr><th>Страна</th><th>Риск</th><th>Почему</th></tr></thead><tbody>
      ${rows(k).map(({ ccs, c }) => `<tr><td>${ccs.map((cc) => `<span class="rk-c">${T.flag(cc)}${esc(T.country(d, cc)?.name || k.countries[cc].name || cc)}</span>`).join("")}</td><td><b class="risk ${L[c.level]?.[1]}">${esc(L[c.level]?.[0] || "")}</b></td><td>${esc(c.text)}</td></tr>`).join("")}
      </tbody></table>
      <p class="small">Источники: ${(k.sources || []).map((x) => `<a href="${esc(x.url)}" rel="noopener noreferrer" target="_blank">${esc(x.title)}</a>`).join(", ")}. Проверено: ${esc(T.date(k.checked || d.meta.updated))}.</p></section>`).join("");
    const TAG = { 1: "армия", 2: "преследование", 3: "ЛГБТ+", study: "учёба" };
    const used = [...new Set((d.orgs || []).flatMap((o) => o.for))];
    $("s-orgf").innerHTML = [["all", "Все"], ...used.map((k) => [k, TAG[k] || k])].map(([k, t], i) => `<button type="button" class="ofb" data-f="${esc(k)}" aria-pressed="${i === 0}">${esc(t[0].toUpperCase() + t.slice(1))}</button>`).join("");
    $("s-orgf").addEventListener("click", (e) => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      $("s-orgf").querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("s-orgs").querySelectorAll(".org").forEach((o) => { o.hidden = b.dataset.f !== "all" && !o.dataset.for.split(" ").includes(b.dataset.f); });
    });
    $("s-orgs").innerHTML = (d.orgs || []).map((o) => `<div class="org" data-for="${esc(o.for.join(" "))}"><p class="org-t"><b>${esc(o.name)}${o.agent ? "*" : ""}</b> <span class="org-tags">${o.for.map((f) => esc(TAG[f] || f)).join(" · ")}</span></p>
      <p>${esc(o.what)}</p>${o.note ? `<p class="small">${esc(o.note)}</p>` : ""}
      ${o.url ? `<p><a href="${esc(o.url)}" rel="noopener noreferrer" target="_blank">${esc(o.urlTitle || o.url)} →</a></p>` : ""}</div>`).join("");
    $("s-lists").innerHTML = s.lists.map((l) => `<section class="phase"><h2>${esc(l.title)}</h2>${l.intro ? `<p>${esc(l.intro)}</p>` : ""}${plan(l.id, l.steps, "Чек-лист")}</section>`).join("");
    T.tabs("sbtabs");
  });
}
