"use strict";
// Вращающийся глобус на главной: от Москвы по очереди «прыгаем» к странам из базы.
// Ортографическая проекция на canvas, без библиотек и внешних запросов.
{
  const box = document.getElementById("globe");
  if (box) init(box);

  async function init(box) {
    const { data, esc } = window.T;
    const [d, world] = await Promise.all([data(), fetch("data/world.json").then((r) => r.json())]);
    const canvas = box.querySelector("canvas");
    const label = box.querySelector(".g-label");
    const ctx = canvas.getContext("2d");
    const rad = Math.PI / 180;
    const HOME = [37.6, 55.75]; // Москва
    const byCc = Object.fromEntries(d.countries.map((c) => [c.cc, c]));
    const withRoutes = new Set(d.routes.map((r) => r.cc));
    const ORDER = ["am", "ge", "kz", "rs", "tr", "de", "pl", "hu", "it", "es", "kr", "ar", "uy"].filter((cc) => withRoutes.has(cc));
    const shapes = world.map((w) => ({ cc: w.c, rings: w.r }));

    // Центр страны: среднее по точкам самого большого кольца
    const centers = {};
    for (const s of shapes) {
      if (!s.cc) continue;
      const big = s.rings.reduce((a, b) => (b.length > a.length ? b : a));
      let x = 0, y = 0, n = big.length / 2;
      for (let i = 0; i < big.length; i += 2) { x += big[i]; y += big[i + 1]; }
      centers[s.cc] = [x / n, y / n];
    }
    centers.am = [44.8, 40.2]; centers.ge = [43.6, 42.1]; centers.rs = [20.8, 44.1]; centers.kr = [127.8, 36.4];

    let R = 0, R0 = 0, zoom = 1, cx = 0, cy = 0, dpr = 1;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      // Холст во всю правую часть первого экрана; планета больше холста и обрезана краями
      const w = box.clientWidth, h = box.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      const wide = w > h * 0.9;
      R0 = (wide ? Math.max(h * 0.8, w * 0.5) : w * 0.62) * dpr; R = R0 * zoom;
      cx = w * dpr * (wide ? 0.55 : 0.5); cy = h * dpr * (wide ? 0.66 : 0.72);
    }
    resize();
    addEventListener("resize", () => { resize(); draw(); });

    let lon0 = 45, lat0 = 35;
    // Проекция; точки на обратной стороне прижимаем к краю диска
    function proj(lon, lat) {
      const l = (lon - lon0) * rad, p = lat * rad, p0 = lat0 * rad;
      const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
      let x = Math.cos(p) * Math.sin(l);
      let y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
      if (cosc < 0) { const k = Math.hypot(x, y) || 1; x /= k; y /= k; }
      return [cx + x * R, cy - y * R, cosc >= 0];
    }
    function invert(px, py) {
      const x = (px - cx) / R, y = (cy - py) / R, rho = Math.hypot(x, y);
      if (rho > 1) return null;
      const c = Math.asin(rho), p0 = lat0 * rad;
      if (rho === 0) return [lon0, lat0];
      const lat = Math.asin(Math.cos(c) * Math.sin(p0) + (y * Math.sin(c) * Math.cos(p0)) / rho);
      const lon = lon0 * rad + Math.atan2(x * Math.sin(c), rho * Math.cos(p0) * Math.cos(c) - y * Math.sin(p0) * Math.sin(c));
      return [((lon / rad + 540) % 360) - 180, lat / rad];
    }
    function inside(lon, lat, flat) {
      let ok = false;
      for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
        const xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
        if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) ok = !ok;
      }
      return ok;
    }

    const dark = () => document.documentElement.classList.contains("is-dark");
    function colors() {
      return dark()
        ? { sea: "#1b2747", land: "#2b2e3a", edge: "#0f1014", home: "#4a4d5a", go: "#ffd400", now: "#ff7a5c", shut: "#5a2a26", rim: "#efede6" }
        : { sea: "#bfe3fb", land: "#f4f2ec", edge: "#121212", home: "#d4d0c6", go: "#ffd400", now: "#e5533a", shut: "#f2c1b6", rim: "#121212" };
    }

    let target = 0, arcT = 0, hover = "";
    function fillOf(cc, k) {
      if (!cc) return k.land;
      if (cc === ORDER[target] && arcT > 0.95) return k.now;
      if (cc === hover) return k.now;
      if (cc === "ru") return k.home;
      if (byCc[cc]?.status === "closed") return k.shut;
      if (withRoutes.has(cc)) return k.go;
      return k.land;
    }

    function draw() {
      const k = colors();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.clip(); // при приближении глобус остаётся кругом
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = k.sea; ctx.fill();
      ctx.lineJoin = "round";
      for (const s of shapes) {
        const fill = fillOf(s.cc, k);
        ctx.beginPath();
        let any = false;
        for (const flat of s.rings) {
          let vis = false;
          for (let i = 0; i < flat.length; i += 2) {
            const [x, y, v] = proj(flat[i], flat[i + 1]);
            if (v) vis = true;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.closePath();
          any = any || vis;
        }
        if (!any) continue;
        ctx.fillStyle = fill; ctx.fill("evenodd");
        ctx.strokeStyle = k.edge; ctx.lineWidth = 0.6 * dpr; ctx.stroke();
      }
      // дуга-прыжок от Москвы
      const cc = ORDER[target];
      if (cc && arcT > 0) {
        const a = vec(HOME), b = vec(centers[cc]);
        const ang = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
        ctx.beginPath();
        let started = false;
        const steps = 48, end = Math.max(1, Math.round(steps * Math.min(arcT, 1)));
        let last = null;
        for (let i = 0; i <= end; i++) {
          const t = i / steps;
          const p = slerp(a, b, ang, t), lift = 1 + 0.12 * Math.sin(Math.PI * t) * Math.min(1, ang * 2);
          const [x, y, v] = proj(Math.atan2(p[1], p[0]) / rad, Math.asin(p[2]) / rad);
          const sx = cx + (x - cx) * lift, sy = cy + (y - cy) * lift;
          if (!v && lift < 1.02) { started = false; continue; }
          started ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
          started = true; last = [sx, sy];
        }
        ctx.setLineDash([5 * dpr, 5 * dpr]);
        ctx.strokeStyle = k.rim; ctx.lineWidth = 2 * dpr; ctx.stroke(); ctx.setLineDash([]);
        const [hx, hy, hv] = proj(...HOME);
        if (hv) { ctx.beginPath(); ctx.arc(hx, hy, 4 * dpr, 0, Math.PI * 2); ctx.fillStyle = k.rim; ctx.fill(); }
        if (last && arcT >= 1) { ctx.beginPath(); ctx.arc(last[0], last[1], 5 * dpr, 0, Math.PI * 2); ctx.fillStyle = k.now; ctx.fill(); ctx.strokeStyle = k.rim; ctx.lineWidth = 1.5 * dpr; ctx.stroke(); }
      }
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(R, R0), 0, Math.PI * 2); ctx.strokeStyle = k.rim; ctx.lineWidth = 2.5 * dpr; ctx.stroke();
    }
    function vec([lon, lat]) {
      const l = lon * rad, p = lat * rad;
      return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
    }
    function slerp(a, b, ang, t) {
      if (ang < 1e-6) return a;
      const s = Math.sin(ang), wa = Math.sin((1 - t) * ang) / s, wb = Math.sin(t * ang) / s;
      return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
    }

    function showLabel(cc) {
      const c = byCc[cc];
      if (!c) { label.hidden = true; return; }
      const free = c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} дней без визы` : "нужна виза";
      const n = d.routes.filter((r) => r.cc === cc).length;
      label.innerHTML = `<b>${esc(c.name)}</b><span>${free}${c.doc === "internal" ? " · по паспорту РФ" : ""} · путей: ${n}</span>`;
      label.hidden = false;
    }

    // Анимация: поворот к стране → прыжок → пауза → следующая
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phase = "turn", t0 = performance.now(), from = [lon0, lat0], running = true;
    let manualUntil = 0, zFrom = 1; // пока человек крутит сам, автопилот ждёт
    const setZoom = (z) => { zoom = Math.max(1, Math.min(5, z)); R = R0 * zoom; };
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    function aim(cc) {
      const [lon, lat] = centers[cc];
      const mid = [(lon + HOME[0]) / 2, Math.max(15, Math.min(50, (lat + HOME[1]) / 2))];
      return mid;
    }
    let last = performance.now();
    function frame(now) {
      if (!running) return;
      if (!ORDER.length) { // стран в базе пока нет: просто медленно крутим планету
        if (now >= manualUntil) lon0 += (now - last) * 0.006;
        last = now; draw(); requestAnimationFrame(frame); return;
      }
      if (now < manualUntil) { requestAnimationFrame(frame); return; }
      if (manualUntil) { manualUntil = 0; phase = "turn"; t0 = now; from = [lon0, lat0]; zFrom = zoom; target = (target + 1) % ORDER.length; label.hidden = true; }
      const cc = ORDER[target];
      const to = aim(cc);
      if (phase === "turn") {
        const t = Math.min(1, (now - t0) / 1400), e = ease(t);
        let dl = ((to[0] - from[0] + 540) % 360) - 180;
        lon0 = from[0] + dl * e; lat0 = from[1] + (to[1] - from[1]) * e; arcT = 0;
        if (zFrom !== 1) setZoom(zFrom + (1 - zFrom) * e);
        if (t >= 1) zFrom = 1;
        if (t >= 1) { phase = "jump"; t0 = now; }
      } else if (phase === "jump") {
        arcT = Math.min(1, (now - t0) / 1100);
        if (arcT >= 1) { phase = "hold"; t0 = now; if (!hover) showLabel(cc); }
      } else if (now - t0 > 2600) {
        phase = "turn"; t0 = now; from = [lon0, lat0]; target = (target + 1) % ORDER.length; if (!hover) label.hidden = true;
      }
      draw();
      requestAnimationFrame(frame);
    }
    if (still) {
      lon0 = 40; lat0 = 40; target = 0; arcT = ORDER.length ? 1 : 0; draw(); if (ORDER.length) showLabel(ORDER[0]);
    } else {
      new IntersectionObserver(([e]) => {
        // Вне экрана не рисуем; скрытую вкладку браузер и так притормаживает
        if (e.isIntersecting && !running) { running = true; t0 = performance.now(); requestAnimationFrame(frame); }
        else if (!e.isIntersecting) running = false;
      }).observe(box);
      requestAnimationFrame(frame);
    }

    // Наведение и клик по стране
    function pick(ev) {
      const r = canvas.getBoundingClientRect();
      const ll = invert((ev.clientX - r.left) * dpr, (ev.clientY - r.top) * dpr);
      if (!ll) return "";
      for (const s of shapes) if (s.cc && withRoutes.has(s.cc) && s.rings.some((f) => inside(ll[0], ll[1], f))) return s.cc;
      return "";
    }
    canvas.addEventListener("mousemove", (ev) => {
      const cc = pick(ev);
      if (cc === hover) return;
      hover = cc; canvas.style.cursor = cc ? "pointer" : "";
      if (cc) showLabel(cc); else if (phase !== "hold") label.hidden = true; else showLabel(ORDER[target]);
      if (still) draw();
    });
    canvas.addEventListener("mouseleave", () => { hover = ""; canvas.style.cursor = ""; if (still) draw(); });
    // Крутить мышью или пальцем, приближать колёсиком, щипком или кнопками
    const pts = new Map();
    let moved = 0, pinch = 0;
    function touched() { manualUntil = performance.now() + 7000; arcT = 0; }
    function redraw() { if (still || manualUntil) draw(); }
    canvas.addEventListener("pointerdown", (ev) => {
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      const p = pts.get(ev.pointerId);
      if (!p) return;
      const dx = ev.clientX - p[0], dy = ev.clientY - p[1];
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) setZoom(zoom * dist / pinch);
        pinch = dist; touched(); redraw(); return;
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4) return;
      const k = (dpr / R) * (180 / Math.PI);
      lon0 -= dx * k; lat0 = Math.max(-80, Math.min(80, lat0 + dy * k));
      touched(); label.hidden = true; canvas.style.cursor = "grabbing"; redraw();
    });
    const up = (ev) => { pts.delete(ev.pointerId); pinch = 0; canvas.style.cursor = ""; };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey && document.activeElement !== canvas) return; // не мешаем прокрутке страницы
      ev.preventDefault();
      setZoom(zoom * Math.exp(-ev.deltaY * 0.0015)); touched(); redraw();
    }, { passive: false });
    box.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => {
      setZoom(b.dataset.zoom === "0" ? 1 : zoom * (+b.dataset.zoom)); touched(); redraw();
    }));
    canvas.addEventListener("keydown", (ev) => {
      const step = 8 / zoom, keys = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (keys[ev.key]) { lon0 += keys[ev.key][0]; lat0 = Math.max(-80, Math.min(80, lat0 + keys[ev.key][1])); }
      else if (ev.key === "+" || ev.key === "=") setZoom(zoom * 1.4);
      else if (ev.key === "-") setZoom(zoom / 1.4);
      else return;
      ev.preventDefault(); touched(); redraw();
    });
    canvas.addEventListener("click", (ev) => { if (moved >= 4) return; const cc = pick(ev); if (cc) location.href = `strana.html?c=${cc}`; });
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }
}
