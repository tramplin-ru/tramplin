"use strict";
{
  const { $, esc, data } = window.T;
  data().then((d) => {
    const t = d.templates;
    $("letters").innerHTML = t.letters.map((l) => `
      <section class="tpl-c"><h2>${esc(l.title)}</h2>
        <div class="tpl"><pre id="tpl-${esc(l.id)}">${esc(l.text)}</pre><button type="button" class="btn2 quiet" data-copy="tpl-${esc(l.id)}">Скопировать</button></div>
      </section>`).join("");
    $("mistakes").innerHTML = t.mistakes.map((x) => `<li>${esc(x)}</li>`).join("");
    // Черновик мотивационного письма: подставляем ответы в скелет, ничего никуда не уходит
    const KEYS = { programme: "[programme]", why: "[one concrete reason connected to this programme]", exp: "[Experience: what you did — a volunteer project, job, school activity — and what you learned from it.]", do: "[what you want to do and learn], and I can contribute [your skills]", next: "[your next step], and this experience will help me [how]", name: "[Your name]" };
    const fill = () => {
      const f = new FormData($("mot"));
      let s = t.motivation;
      for (const [k, ph] of Object.entries(KEYS)) { const v = String(f.get(k) || "").trim(); if (v) s = s.replace(ph, v); }
      $("mot-out").textContent = s;
    };
    $("mot").addEventListener("input", fill);
    fill();
  });
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-copy]");
    if (!b) return;
    navigator.clipboard?.writeText($(b.dataset.copy).textContent).then(() => { b.textContent = "Скопировано"; setTimeout(() => (b.textContent = "Скопировать"), 1500); });
  });
}
