"use strict";
// Карта на главной: плоская (Меркатор), Европа, Кавказ и Центральная Азия.
// Страны из базы подсвечены, от Москвы по очереди «летит» дуга. Без библиотек и внешних запросов.
{
  const box = document.getElementById("globe");
  if (box) init(box);

  async function init(box) {
    const { data, esc, army } = window.T;
    const [d, world, free] = await Promise.all([data(), fetch("data/world.json", { cache: "no-cache" }).then((r) => r.json()), fetch("data/freedom.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => null)]);
    const canvas = box.querySelector("canvas");
    const label = box.querySelector(".g-label");
    const ctx = canvas.getContext("2d");
    const rad = Math.PI / 180;
    const HOME = [37.6, 55.75]; // Москва
    const byCc = Object.fromEntries(d.countries.map((c) => [c.cc, c]));
    const withRoutes = new Set(d.routes.map((r) => r.cc));
    const more = Object.fromEntries((d.visaFree?.list || []).map((x) => [x.cc, x])); // без полных путей, только правила въезда
    // Туда, где призывнику опасно, дугу не ведём
    const ORDER = d.countries.map((c) => c.cc).filter((cc) => withRoutes.has(cc) && army(d, cc)?.level !== "high");
    // Контуры, которые пересекают 180-й меридиан (Чукотка, Фиджи), «разворачиваем»:
    // вместо прыжка 180 → −180 продолжаем 181, 182… Иначе через всю карту тянутся полосы.
    const unwrap = (flat) => {
      const out = flat.slice();
      let off = 0;
      for (let i = 2; i < flat.length; i += 2) {
        const dx = flat[i] - flat[i - 2];
        if (dx > 180) off -= 360; else if (dx < -180) off += 360;
        out[i] = flat[i] + off;
      }
      return off === 0 ? out : flat; // не замкнулось (Антарктида) — оставляем как есть
    };
    const south = (flat) => { for (let i = 1; i < flat.length; i += 2) if (flat[i] > -55) return false; return true; };
    const shapes = world.map((w) => ({ cc: w.c || (byCc[w.i] || more[w.i] ? w.i : ""), iso: w.i, rings: w.r.filter((f) => !south(f)).map(unwrap) })).filter((s) => s.rings.length);

    // Центр страны: среднее по точкам самого большого кольца
    const centers = {};
    for (const s of shapes) {
      if (!s.cc) continue;
      const big = s.rings.reduce((a, b) => (b.length > a.length ? b : a));
      let x = 0, y = 0, n = big.length / 2;
      for (let i = 0; i < big.length; i += 2) { x += big[i]; y += big[i + 1]; }
      centers[s.cc] = [x / n, y / n];
    }
    Object.assign(centers, { am: [44.8, 40.2], ge: [43.6, 42.1], rs: [20.8, 44.1], kr: [127.8, 36.4], ru: [37.6, 55.75] });

    // Вид: центр карты (lon0, lat0) и масштаб в пикселях на градус
    const START = { lon: 42, lat: 48, span: 95 }; // по ширине видно ~95° долготы
    const WORLD = { lon: 14, lat: 22, span: 270 }; // общий план: от Мексики до Вьетнама
    let lon0 = WORLD.lon, lat0 = WORLD.lat, zoom = 0, K = 1, cx = 0, cy = 0, dpr = 1, W = 0, H = 0;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.clientWidth; H = box.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      const wide = W > H * 0.9;
      cx = W * dpr * (wide ? 0.58 : 0.5); cy = H * dpr * 0.5;
      setZoom(zoom);
    }
    let whole = 0; // масштаб, при котором видны все страны
    function setZoom(z) {
      const wide = W > H * 0.9, one = (Math.max(W, 320) * dpr / START.span) * (wide ? 1 : 1.6);
      whole = Math.min((W * dpr * (wide ? 0.8 : 1)) / WORLD.span, (H * dpr) / 175) / one;
      zoom = Math.max(whole, Math.min(6, z)); K = one * zoom;
    }
    const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(84, lat)) * rad) / 2)) / rad;
    const unmerc = (y) => (2 * Math.atan(Math.exp(y * rad)) - Math.PI / 2) / rad;
    const proj = (lon, lat) => [cx + (lon - lon0) * K, cy - (merc(lat) - merc(lat0)) * K];
    const invert = (px, py) => [lon0 + (px - cx) / K, unmerc(merc(lat0) - (py - cy) / K)];
    const clampView = () => { lon0 = Math.max(-150, Math.min(150, lon0)); lat0 = Math.max(-50, Math.min(72, lat0)); };
    resize();
    const toWorld = () => { lon0 = WORLD.lon; lat0 = WORLD.lat; setZoom(0); };
    addEventListener("resize", () => { resize(); draw(); });

    function inside(lon, lat, flat) {
      let ok = false;
      for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
        const xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
        if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) ok = !ok;
      }
      return ok;
    }

    const dark = () => document.documentElement.classList.contains("is-dark");
    const colors = () => dark()
      ? { sea: "#14262e", land: "#2b2e3a", edge: "#0f1014", home: "#2a2c35", now: "#74c3dd", low: "#2f9e77", mid: "#d79a2b", high: "#c8372d", shut: "#4a4950", ink: "#efede6" }
      : { sea: "#d3e8ef", land: "#f4f2ec", edge: "#121212", home: "#e9e5dc", now: "#1f6f8b", low: "#3f9f7c", mid: "#efbb55", high: "#c5281c", shut: "#b3aea6", ink: "#121212" };

    // Слой «уровень свобод»: категории индекса, цвета от красного к зелёному
    let mode = "routes";
    const names = (() => { try { return new Intl.DisplayNames(["ru"], { type: "region" }); } catch { return null; } })();
    const CATS = free?.cats_def || [];
    const catOf = (iso) => { const v = free?.scores?.[iso]; return v == null ? null : CATS.find((c) => v >= c.min) || CATS[CATS.length - 1]; };
    function freeFill(iso, k) {
      const c = catOf(iso);
      if (iso === hover) return k.now;
      return c ? (dark() ? c.dark : c.light) : k.land;
    }
    let target = 0, arcT = 0, hover = "";
    function fillOf(cc, k) {
      if (!cc) return k.land;
      if (cc === "ru") return k.home;
      if (byCc[cc] && !withRoutes.has(cc)) return k.shut;
      const a = army(d, cc);
      if (a) return k[a.level];
      return k.land;
    }

    function draw() {
      const k = colors();
      ctx.fillStyle = k.sea; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineJoin = "round";
      const [wl] = invert(0, 0), [el] = invert(canvas.width, 0);
      const path = (s) => {
        ctx.beginPath();
        let any = false;
        for (const flat of s.rings) {
          // пропускаем кольца целиком за краем экрана
          let minX = 999, maxX = -999;
          for (let i = 0; i < flat.length; i += 2) { if (flat[i] < minX) minX = flat[i]; if (flat[i] > maxX) maxX = flat[i]; }
          if (maxX < wl - 2 || minX > el + 2) continue;
          any = true;
          for (let i = 0; i < flat.length; i += 2) {
            const [x, y] = proj(flat[i], flat[i + 1]);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.closePath();
        }
        return any;
      };
      for (const s of shapes) {
        if (!path(s)) continue;
        ctx.fillStyle = mode === "free" ? freeFill(s.iso, k) : fillOf(s.cc, k); ctx.fill("evenodd");
        ctx.strokeStyle = k.edge; ctx.lineWidth = 0.6 * dpr; ctx.stroke();
      }
      // Выбранная страна: цвет риска остаётся, добавляем толстый контур
      const act = mode === "routes" ? hover || (arcT > 0.95 ? ORDER[target] : "") : "";
      for (const s of shapes) if (act && s.cc === act && path(s)) { ctx.strokeStyle = k.ink; ctx.lineWidth = 2.4 * dpr; ctx.stroke(); }
      // Москва
      const [hx, hy] = proj(...HOME);
      ctx.beginPath(); ctx.arc(hx, hy, 4.5 * dpr, 0, Math.PI * 2); ctx.fillStyle = k.ink; ctx.fill();
      // дуга-перелёт от Москвы: кривая Безье, приподнятая над прямой
      const cc = ORDER[target];
      if (mode === "routes" && cc && arcT > 0) {
        const [bx, by] = proj(...centers[cc]);
        const mx = (hx + bx) / 2, my = (hy + by) / 2, len = Math.hypot(bx - hx, by - hy);
        const qx = mx, qy = my - len * 0.35;
        ctx.beginPath(); ctx.moveTo(hx, hy);
        const steps = 40, end = Math.round(steps * Math.min(arcT, 1));
        let px = hx, py = hy;
        for (let i = 1; i <= end; i++) {
          const t = i / steps;
          px = (1 - t) ** 2 * hx + 2 * (1 - t) * t * qx + t * t * bx;
          py = (1 - t) ** 2 * hy + 2 * (1 - t) * t * qy + t * t * by;
          ctx.lineTo(px, py);
        }
        ctx.setLineDash([5 * dpr, 5 * dpr]); ctx.strokeStyle = k.ink; ctx.lineWidth = 2 * dpr; ctx.stroke(); ctx.setLineDash([]);
        if (arcT >= 1) { ctx.beginPath(); ctx.arc(bx, by, 5 * dpr, 0, Math.PI * 2); ctx.fillStyle = k.now; ctx.fill(); ctx.strokeStyle = k.ink; ctx.lineWidth = 1.5 * dpr; ctx.stroke(); }
      }
    }

    function showFree(iso) {
      label.classList.remove("up");
      const v = free?.scores?.[iso], c = catOf(iso);
      if (!iso) { label.hidden = true; return; }
      let n = iso; try { n = names?.of(iso.toUpperCase()) || iso; } catch {}
      label.innerHTML = `<b>${esc(n)}</b><span>${v == null ? "нет данных" : `${esc(String(v).replace(".", ","))} из ${esc(free.max)} · ${esc(c.name)}`}</span>`;
      label.hidden = false;
    }
    function showLabel(cc) {
      // Страна внизу карты — подпись сверху, чтобы её не закрыть
      if (centers[cc]) label.classList.toggle("up", proj(...centers[cc])[1] > canvas.height * 0.55);
      const c = byCc[cc], x = more[cc], a = army(d, cc);
      const risk = a && (x || withRoutes.has(cc)) ? `<span class="g-r">Призывнику: <b class="${a.cls}">${a.word}</b></span>` : "";
      if (x) { label.innerHTML = `<b>${esc(x.name)}</b><span>${esc(x.term)}</span>${risk}`; label.hidden = false; return; }
      if (c && !withRoutes.has(cc)) { label.innerHTML = `<b>${esc(c.name)}</b><span>${esc(c.entry)}</span>`; label.hidden = false; return; }
      if (!c) { label.hidden = true; return; }
      const free = c.visaFreeText ? `без визы, ${esc(c.visaFreeText)}` : c.visaFreeDays >= 365 ? "год без визы" : c.visaFreeDays ? `${c.visaFreeDays} дней без визы` : "нужна виза";
      const n = d.routes.filter((r) => r.cc === cc).length;
      label.innerHTML = `<b>${esc(c.name)}</b><span>${free}${c.doc === "internal" ? " · по паспорту РФ" : ""} · путей: ${n}</span>${risk}`;
      label.hidden = false;
    }

    // Автопилот: плавно сдвигаем карту к стране → дуга → пауза → следующая. Без стран карта стоит.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phase = "world", t0 = performance.now(), from = [lon0, lat0], running = false, manualUntil = 0, zFrom = zoom;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    function aim(cc) {
      const [lon, lat] = centers[cc], far = Math.abs(lon - HOME[0]), my = (merc(lat) + merc(HOME[1])) / 2;
      if (far < 45) return [(lon + HOME[0]) / 2 + 4, Math.max(35, Math.min(58, (lat + HOME[1]) / 2)), 1];
      // Далёкая страна: отъезжаем так, чтобы Москва и она были видны вместе
      const one = K / zoom, z = Math.min((W * dpr) / (far * 1.75), (H * dpr) / (Math.abs(merc(lat) - merc(HOME[1])) * 1.75)) / one;
      return [(lon + HOME[0]) / 2, unmerc(my + 8), Math.min(1, z)];
    }
    function frame(now) {
      if (!running) return;
      if (now < manualUntil || mode === "free") { requestAnimationFrame(frame); return; }
      if (manualUntil) { manualUntil = 0; phase = "move"; t0 = now; from = [lon0, lat0]; zFrom = zoom; target = (target + 1) % ORDER.length; label.hidden = true; }
      const cc = ORDER[target], to = aim(cc);
      if (phase === "world") { if (now - t0 > 3500) { phase = "move"; t0 = now; from = [lon0, lat0]; zFrom = zoom; } else { requestAnimationFrame(frame); return; } }
      if (phase === "move") {
        const t = Math.min(1, (now - t0) / 1400), e = ease(t);
        lon0 = from[0] + (to[0] - from[0]) * e; lat0 = from[1] + (to[1] - from[1]) * e; arcT = 0;
        setZoom(zFrom + (to[2] - zFrom) * e);
        if (t >= 1) { phase = "jump"; t0 = now; }
      } else if (phase === "jump") {
        arcT = Math.min(1, (now - t0) / 1100);
        if (arcT >= 1) { phase = "hold"; t0 = now; if (!hover) showLabel(cc); }
      } else if (now - t0 > 2600) {
        phase = "move"; t0 = now; from = [lon0, lat0]; zFrom = zoom; target = (target + 1) % ORDER.length; if (!hover) label.hidden = true;
      }
      draw();
      requestAnimationFrame(frame);
    }
    draw();
    if (still) draw();
    else if (ORDER.length) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; t0 = performance.now(); requestAnimationFrame(frame); }
        else if (!e.isIntersecting) running = false;
      }).observe(box);
    }

    // Двигать мышью или пальцем, приближать колёсиком (после клика или с Ctrl), щипком или кнопками
    function pick(ev) {
      const r = canvas.getBoundingClientRect();
      const [lon, lat] = invert((ev.clientX - r.left) * dpr, (ev.clientY - r.top) * dpr);
      if (mode === "free") { for (const s of shapes) if (s.iso && s.rings.some((f) => inside(lon, lat, f))) return s.iso; return ""; }
      for (const s of shapes) if (s.cc && s.cc !== "ru" && s.rings.some((f) => inside(lon, lat, f))) return s.cc;
      return "";
    }
    const pts = new Map();
    let moved = 0, pinch = 0;
    const touched = () => { if (ORDER.length) { manualUntil = performance.now() + 7000; arcT = 0; } };
    const zoomAt = (z, px = cx, py = cy) => { // приближаем к точке под курсором
      const [lon, lat] = invert(px, py);
      setZoom(z);
      const [nx, ny] = proj(lon, lat);
      lon0 += (nx - px) / K; lat0 = unmerc(merc(lat0) - (ny - py) / K);
      clampView();
    };
    canvas.addEventListener("pointerdown", (ev) => {
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      const p = pts.get(ev.pointerId);
      if (!p) {
        const cc = pick(ev);
        if (cc !== hover) { hover = cc; canvas.style.cursor = cc && mode === "routes" ? "pointer" : ""; if (mode === "free") { showFree(cc); draw(); return; } cc ? showLabel(cc) : (label.hidden = true); draw(); }
        return;
      }
      const dx = ev.clientX - p[0], dy = ev.clientY - p[1];
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoomAt(zoom * dist / pinch);
        pinch = dist; touched(); draw(); return;
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4) return;
      lon0 -= (dx * dpr) / K; lat0 = unmerc(merc(lat0) + (dy * dpr) / K); clampView();
      touched(); label.hidden = true; canvas.style.cursor = "grabbing"; draw();
    });
    const up = (ev) => { pts.delete(ev.pointerId); pinch = 0; canvas.style.cursor = ""; };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("mouseleave", () => { if (hover) { hover = ""; draw(); } });
    canvas.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey && document.activeElement !== canvas) return; // не мешаем прокрутке страницы
      ev.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoomAt(zoom * Math.exp(-ev.deltaY * 0.0015), (ev.clientX - r.left) * dpr, (ev.clientY - r.top) * dpr); touched(); draw();
    }, { passive: false });
    box.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.zoom === "0") toWorld(); else zoomAt(zoom * +b.dataset.zoom);
      touched(); draw();
    }));
    canvas.addEventListener("keydown", (ev) => {
      const step = 60 / K, keys = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (keys[ev.key]) { lon0 += keys[ev.key][0] * dpr; lat0 += keys[ev.key][1] * dpr; clampView(); }
      else if (ev.key === "+" || ev.key === "=") zoomAt(zoom * 1.4);
      else if (ev.key === "-") zoomAt(zoom / 1.4);
      else return;
      ev.preventDefault(); touched(); draw();
    });
    let tapped = "";
    canvas.addEventListener("click", (ev) => { if (moved >= 4) return; const cc = pick(ev); if (mode === "free") { showFree(cc); return; } 
      // На телефоне первое касание показывает подпись, второе открывает страну
      if (ev.pointerType === "touch" && cc !== tapped) { tapped = cc; cc ? showLabel(cc) : (label.hidden = true); touched(); return; }
      if (cc) location.href = more[cc] ? "strany.html#bez-vizy" : `strana.html?c=${cc}`; });
    canvas.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") { hover = ""; label.hidden = true; draw(); } });
    // Переключатель слоёв
    const legend = box.querySelector(".g-legend"), routesLegend = legend.innerHTML;
    box.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.mode;
      box.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      hover = ""; label.hidden = true; arcT = mode === "routes" ? arcT : 0;
      legend.innerHTML = mode === "free" && free
        ? CATS.map((c) => `<span class="lgi"><span class="lg" style="background:${dark() ? c.dark : c.light}"></span>${esc(c.name)}</span>`).join(" ") + ` <a href="${esc(free.source_url)}" rel="noopener noreferrer" target="_blank">${esc(free.index)}, ${esc(free.edition)}</a>`
        : routesLegend;
      if (mode === "routes") { manualUntil = performance.now(); }
      draw();
    }));
    if (!free) box.querySelector(".g-mode")?.remove();
    if (free && new URLSearchParams(location.search).get("sloy") === "svobody") box.querySelector('[data-mode="free"]').click();
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }
}
