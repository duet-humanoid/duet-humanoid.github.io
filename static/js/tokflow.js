/* DUET-VLA project page: which parts of the two tokenizers each training dataset trains (#tokenizer-flow).
   Markup: build/make_tokflow.py. Every part carries data-on = the datasets that train it (h human, r robot, m mocap);
   data-only marks labels shown for one dataset. Pointing at (or tapping, or focusing) a dataset card selects it. Until
   the reader does, the figure steps through the three datasets while it is on screen. */
(function () {
  "use strict";
  var root = document.getElementById("tokenizer-flow");
  var svg = root && root.querySelector("svg.tf");
  if (!svg || !svg.classList) return;

  var KEYS = ["h", "r", "m"];
  var STEP = 3400;   // ms per dataset while stepping on its own
  var SHADES = {
    v: ["#1e4f87", "#2b6cb0", "#4a86c5", "#7aa7d6", "#a9c6e6", "#cfe0f2"],
    k: ["#a14a0c", "#d4691a", "#e58a45", "#f0ab78", "#f6cba9", "#fbe3cf"]
  };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function all(scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); }
  var cards = all(svg, ".tf-card"), segs = all(root, ".tf-seg button"), descs = all(root, ".tf-desc");
  var parts = all(svg, "[data-on]"), only = all(svg, "[data-only]"), books = all(svg, ".tf-cb");
  var cur = null, touched = false, visible = false, cycle = 0, shimmer = 0;

  function has(el, attr, k) { return (" " + el.getAttribute(attr) + " ").indexOf(" " + k + " ") >= 0; }

  function show(k) {
    if (k === cur) return;
    cur = k;
    parts.forEach(function (el) {
      var on = has(el, "data-on", k);
      el.classList.toggle("is-on", on);
      el.classList.toggle("is-off", !on);
    });
    only.forEach(function (el) { el.style.display = has(el, "data-only", k) ? "inline" : "none"; });
    cards.forEach(function (c) {
      var a = c.getAttribute("data-key") === k;
      c.classList.toggle("is-active", a);
      c.classList.toggle("is-idle", !a);
      c.setAttribute("aria-pressed", a ? "true" : "false");
    });
    segs.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-key") === k ? "true" : "false"); });
    descs.forEach(function (d) {
      var a = d.getAttribute("data-key") === k;
      d.classList.toggle("is-hidden", !a);
      d.setAttribute("aria-hidden", a ? "false" : "true");
    });
  }

  function take(k) { touched = true; stopCycle(); show(k); }

  function startCycle() {
    if (touched || reduce || cycle || !visible) return;
    cycle = window.setInterval(function () { show(KEYS[(KEYS.indexOf(cur) + 1) % KEYS.length]); }, STEP);
  }
  function stopCycle() { if (cycle) { window.clearInterval(cycle); cycle = 0; } }

  // the codebooks in use re-draw a few codes, as if new windows were being quantised
  function startShimmer() {
    if (reduce || shimmer || !visible) return;
    shimmer = window.setInterval(function () {
      books.forEach(function (b) {
        if (!b.classList.contains("is-on")) return;
        var cells = b.querySelectorAll(".tf-cell"), pal = SHADES[b.getAttribute("data-cb")], i;
        for (i = 0; i < 4; i++) cells[(Math.random() * cells.length) | 0].setAttribute("fill", pal[(Math.random() * pal.length) | 0]);
      });
    }, 380);
  }
  function stopShimmer() { if (shimmer) { window.clearInterval(shimmer); shimmer = 0; } }

  cards.forEach(function (c) {
    var k = c.getAttribute("data-key");
    c.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") take(k); });
    c.addEventListener("click", function () { take(k); });
    c.addEventListener("focus", function () { take(k); });
    c.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); take(k); }
    });
  });
  segs.forEach(function (b) { b.addEventListener("click", function () { take(b.getAttribute("data-key")); }); });

  // on a phone the buttons above the figure pick the dataset, so the drawing leaves out its own data column
  var narrow = window.matchMedia && window.matchMedia("(max-width: 760px)");
  function fit() { svg.setAttribute("viewBox", narrow && narrow.matches ? "292 0 908 706" : "0 0 1200 706"); }
  if (narrow) {
    fit();
    if (narrow.addEventListener) narrow.addEventListener("change", fit); else if (narrow.addListener) narrow.addListener(fit);
  }

  root.classList.add("tf-live");
  var q = /[?&]tf=([hrm])\b/.exec(window.location.search);   // ?tf=m opens on one dataset and does not step
  if (q) { touched = true; show(q[1]); } else show("h");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) { startCycle(); startShimmer(); } else { stopCycle(); stopShimmer(); }
    }, { threshold: 0.35 }).observe(svg);
  } else {
    visible = true; startCycle(); startShimmer();
  }
})();
