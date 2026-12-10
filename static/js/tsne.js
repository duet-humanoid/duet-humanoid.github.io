/* DUET-VLA project page: animated raw-motion -> token maps.
   Data: static/data/tsne_morph.json (build/make_tsne_morph.py).  One progress value p (0 = raw motion, 1 = tokens) drives
   both canvases; it can be reversed at any moment. */
(function () {
  "use strict";
  var root = document.getElementById("morph");
  if (!root || !window.fetch) return;

  var COL = { human: "#d1495b", humanoid: "#33475b", ink: "#1f2933" };
  var TRAVEL = 1700;      // ms from one map to the other
  var STAGGER = 0.38;     // share of the travel used to spread the starts
  var SWIRL = 0.16;       // sideways bow of a path, as a share of its length
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var buttons = Array.prototype.slice.call(root.querySelectorAll("[data-view]"));
  var tip = document.getElementById("morph-tip");
  var maps = [], p = 0, goal = 0, last = 0, raf = 0;

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function makeMap(card, d) {
    var canvas = card.querySelector("canvas"), n = d.src.length, i;
    var m = { card: card, canvas: canvas, ctx: canvas.getContext("2d"), d: d, n: n, x: new Float32Array(n), y: new Float32Array(n), delay: new Float32Array(n), size: 0, hover: -1 };
    // dots on the left of the raw map leave first: the cloud sweeps across instead of jumping
    for (i = 0; i < n; i++) m.delay[i] = STAGGER * (0.75 * d.raw[2 * i] / 1000 + 0.25 * ((i * 0.618034) % 1));
    return m;
  }

  function place(m, i, e) {
    var d = m.d, x0 = d.raw[2 * i], y0 = d.raw[2 * i + 1], dx = d.tok[2 * i] - x0, dy = d.tok[2 * i + 1] - y0, b = SWIRL * Math.sin(Math.PI * e);
    return [x0 + dx * e - dy * b, y0 + dy * e + dx * b];
  }

  function px(m, v) { return 10 + v / 1000 * (m.size - 20); }
  function py(m, v) { return m.size - px(m, v); }

  function dot(m, i, r, ring) {
    var c = m.ctx;
    c.beginPath(); c.arc(m.x[i], m.y[i], r, 0, 6.2832); c.fillStyle = m.d.human[m.d.src[i]] ? COL.human : COL.humanoid; c.fill();
    if (ring) { c.lineWidth = 2; c.strokeStyle = "#fff"; c.stroke(); }
  }

  function trail(m, i) {        // the whole path of one dot, hollow end at the map it is not on
    var c = m.ctx, k, q, end = place(m, i, p < 0.5 ? 1 : 0);
    c.beginPath();
    for (k = 0; k <= 40; k++) { q = place(m, i, k / 40); if (k) c.lineTo(px(m, q[0]), py(m, q[1])); else c.moveTo(px(m, q[0]), py(m, q[1])); }
    c.lineWidth = 1.6; c.strokeStyle = m.d.human[m.d.src[i]] ? COL.human : COL.humanoid; c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(px(m, end[0]), py(m, end[1]), 5, 0, 6.2832); c.fillStyle = "#fff"; c.fill(); c.stroke();
  }

  function draw(m) {
    if (!m.size) return;
    var c = m.ctx, i, q, t, r = m.size < 380 ? 2 : 2.6, h = m.hover, w;
    c.clearRect(0, 0, m.size, m.size);
    c.globalAlpha = h < 0 ? 0.72 : 0.16;
    for (i = 0; i < m.n; i++) {
      t = (p - m.delay[i]) / (1 - STAGGER); q = place(m, i, ease(t < 0 ? 0 : t > 1 ? 1 : t));
      m.x[i] = px(m, q[0]); m.y[i] = py(m, q[1]);
      dot(m, i, r);
    }
    c.globalAlpha = 1;
    if (h < 0) return;
    w = m.d.twin ? m.d.twin[h] : -1;
    if (p === goal) { trail(m, h); if (w >= 0) trail(m, w); }
    if (w >= 0) {               // the same motion on the other embodiment
      c.beginPath(); c.moveTo(m.x[h], m.y[h]); c.lineTo(m.x[w], m.y[w]); c.lineWidth = 2.2; c.strokeStyle = COL.ink; c.stroke();
      dot(m, w, 6.5, true);
    }
    dot(m, h, 6.5, true);
  }

  function drawAll() { maps.forEach(draw); }

  function tick(now) {
    var gap = now - last, step = gap > 500 ? 1 : Math.min(gap, 80) / TRAVEL; last = now;   // a paused or throttled tab goes straight to the end
    p = goal > p ? Math.min(goal, p + step) : Math.max(goal, p - step);
    drawAll();
    raf = p === goal ? 0 : requestAnimationFrame(tick);
  }

  function show(view) {
    goal = view === "tok" ? 1 : 0;
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === view)); });
    maps.forEach(function (m) {
      m.card.querySelector("[data-num=probe]").textContent = m.d.probe[goal].toFixed(1) + " %";
      m.card.querySelector("[data-num=mix]").textContent = m.d.mix[goal].toFixed(1) + " %";
      setHover(m, -1);
    });
    if (reduce) { p = goal; drawAll(); return; }
    if (!raf && p !== goal) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  function setHover(m, i) {
    if (m.hover === i) return;
    m.hover = i; if (i < 0) tip.hidden = true;
    if (!raf) draw(m);
  }

  function pick(m, ev) {
    if (raf) return;
    var b = m.canvas.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, best = 144, hit = -1, i, dx, dy;
    for (i = 0; i < m.n; i++) { dx = m.x[i] - x; dy = m.y[i] - y; if (dx * dx + dy * dy < best) { best = dx * dx + dy * dy; hit = i; } }
    setHover(m, hit);
    if (hit < 0) return;
    var s = m.d.src[hit], name = m.d.names[s];
    tip.textContent = (m.d.human[s] ? "Human" : "Humanoid") + " · " + name + (m.d.twin && m.d.twin[hit] >= 0 ? ". Solid line: the same motion on the " + (m.d.human[s] ? "G1" : "human") + "." : "");
    tip.hidden = false;
    var w = tip.offsetWidth, left = ev.clientX + 14; if (left + w > window.innerWidth - 8) left = ev.clientX - w - 14;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = (ev.clientY + 16) + "px";
  }

  function resize(m) {
    var s = Math.floor(m.canvas.clientWidth), r = Math.min(window.devicePixelRatio || 1, 2);
    if (!s || (s === m.size && m.ratio === r)) return;
    m.size = s; m.ratio = r; m.canvas.width = s * r; m.canvas.height = s * r; m.ctx.setTransform(r, 0, 0, r, 0, 0); draw(m);
  }

  function start(data) {
    maps = Array.prototype.map.call(root.querySelectorAll("[data-map]"), function (card) { return makeMap(card, data[card.getAttribute("data-map")]); });
    maps.forEach(function (m) {
      resize(m);
      if ("ResizeObserver" in window) new ResizeObserver(function () { resize(m); }).observe(m.canvas);
      m.canvas.addEventListener("pointermove", function (ev) { if (ev.pointerType !== "touch") pick(m, ev); });
      m.canvas.addEventListener("pointerdown", function (ev) { pick(m, ev); });
      m.canvas.addEventListener("pointerleave", function (ev) { if (ev.pointerType !== "touch") setHover(m, -1); });
    });
    if (!("ResizeObserver" in window)) window.addEventListener("resize", function () { maps.forEach(resize); });
    window.addEventListener("scroll", function () { maps.forEach(function (m) { setHover(m, -1); }); }, { passive: true });
    buttons.forEach(function (b) { b.disabled = false; b.addEventListener("click", function () { show(b.getAttribute("data-view")); }); });
    show("raw");
  }

  function load() {
    fetch("static/data/tsne_morph.json?v=20261210b").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(start)
      .catch(function () { root.querySelector(".morph-note").hidden = false; });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "800px" });
    io.observe(root);
  } else load();
})();
