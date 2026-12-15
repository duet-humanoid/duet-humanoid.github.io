/* DUET-VLA project page: results chart, task browser, video playback.
   Every number below is copied from a result file; see build/SOURCES.md. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- data
  // ref  = π0.5 rate reported in the benchmark paper (Table S8), not run by us.
  // other = best other reported baseline, listed only where it is above the reported π0.5.
  // r = successes of Ours (fixed 2026-12-15: 8 code queries inside the VLM, stage 1 codes only 40k, stage 2 actions only
  // 80k; evaluated 2026-12-15, B200 GPUs 4,5, 16 simulators); j = the earlier readout variant with the code losses kept in
  // stage 2 at the stage-1 weights 0.1 / 0.05 (80k; called Ours-J, then Ours until 2026-12-15); c = Ours-C; o = the readout
  // recipe with the code losses off in stage 2 (100k steps); b = our own π0.5 (120k steps); out of 60 episodes.  P&PBox: the runs with the corrected instruction (†);
  // with the released alias table the policy receives the environment id, and Ours-C and Ours score 0 of 60.
  var TASKS = [
    { key: "football",   label: "Football‡",  sub: "",                      suite: "HOI", ref: 10.0, other: { name: "DP", v: 53.3 }, c: 27, j: 36, o: 38, b: 38, r: 37 },
    { key: "doubledesk", label: "DoubleDesk", sub: "",                      suite: "HOI", ref: 30.0, other: { name: "DP", v: 35.0 }, c: 17, j: 20, o: 25, b: 20, r: 21 },
    { key: "ppbox",      label: "P&PBox†",    sub: "",                      suite: "HOI", ref: 75.0, other: null, c: 38, j: 41, o: 36, b: 39, r: 44 },
    { key: "opendoor",   label: "OpenDoor",   sub: "",                      suite: "HSI", ref: 85.0, other: null, c: 48, j: 55, o: 50, b: 48, r: 54 },
    { key: "sitsofa",    label: "SitSofa",    sub: "",                      suite: "HSI", ref: 70.0, other: { name: "DP", v: 83.3 }, c: 48, j: 54, o: 51, b: 52, r: 48 },
    { key: "boxing",     label: "Boxing",     sub: "",                      suite: "HSI", ref: 71.7, other: null, c: 49, j: 53, o: 45, b: 43, r: 45 },
    { key: "visnavi",    label: "VisNavi",    sub: "",                      suite: "HSI", ref: 35.0, other: { name: "DP", v: 50.0 }, c: 50, j: 54, o: 52, b: 50, r: 51 }
  ];
  var N = 60;
  // Suite averages = mean of the task rates above (benchmark format).
  var SUITES = [
    { label: "HOI Avg", sub: "3 tasks", ref: 38.33, c: 45.56, j: 53.89, r: 56.67 },
    { label: "HSI Avg", sub: "4 tasks",           ref: 65.42, c: 81.25, j: 90.00, r: 82.50 }
  ];
  // Example episodes of Ours (r, 2026-12-15; rules R1 / R2, build/pick_r4_clips.py), outcome counts over the 60 episodes of the cell.
  var CLIPS = [
    { key: "football", label: "Football", text: "Kick the football into the goal.", limit: "40 s",
      counts: "37 successes, 22 timeouts, 1 fall",
      ok: { file: "football_success", note: "seed 1, scene 0 · 6.9 s" },
      no: { file: "football_failure", reason: "timeout", note: "seed 0, scene 0 · 40 s limit" } },
    { key: "doubledesk", label: "DoubleDesk", text: "Put the hammer from the right table into the basket on the left table.", limit: "40 s",
      counts: "21 successes, 15 timeouts, 24 falls",
      ok: { file: "doubledesk_success", note: "seed 0, scene 10 · 21.9 s" },
      no: { file: "doubledesk_failure", reason: "fall", note: "seed 2, scene 0 · 31.0 s" } },
    { key: "ppbox", label: "P&PBox", text: "Move the box from the table onto the shelf.", limit: "29 s",
      counts: "44 successes, 16 timeouts",
      ok: { file: "ppbox_corrected_success", note: "seed 2, scene 5 · 10.4 s" },
      no: { file: "ppbox_corrected_failure", reason: "timeout", note: "seed 0, scene 3 · 29 s limit" } },
    { key: "opendoor", label: "OpenDoor", text: "Open the door.", limit: "36 s",
      counts: "54 successes, 6 timeouts",
      ok: { file: "opendoor_success", note: "seed 1, scene 11 · 11.6 s" },
      no: { file: "opendoor_failure", reason: "timeout", note: "seed 0, scene 11 · 36 s limit" } },
    { key: "sitsofa", label: "SitSofa", text: "Sit on the sofa.", limit: "40 s",
      counts: "48 successes, 12 timeouts",
      ok: { file: "sitsofa_success", note: "seed 1, scene 11 · 10.2 s" },
      no: { file: "sitsofa_failure", reason: "timeout", note: "seed 0, scene 0 · 40 s limit" } },
    { key: "boxing", label: "Boxing", text: "Strike the green markers on the punching bag.", limit: "18 s",
      counts: "45 successes, 15 timeouts",
      ok: { file: "boxing_success", note: "seed 2, scene 8 · 4.5 s" },
      no: { file: "boxing_failure", reason: "timeout", note: "seed 0, scene 3 · 18 s limit" } },
    { key: "visnavi", label: "VisNavi", text: "Avoid obstacles and move to the yellow marked area.", limit: "36 s",
      counts: "51 successes, 6 timeouts, 3 falls",
      ok: { file: "visnavi_success", note: "seed 1, scene 19 · 12.8 s" },
      no: { file: "visnavi_failure", reason: "timeout", note: "seed 0, scene 6 · 36 s limit" } }
  ];

  // GRAIL, the seven tasks of the paper (the first block of tiles). Successes out of 60 trials with the
  // objects at placements not used in training. base = our own π0.5 (120k steps); ours = Ours on GRAIL (r4):
  // code queries inside the VLM, stage 1 codes only (40k), stage 2 actions only (80k). Both on the B200 (20 robots).
  var GRAIL = [
    { label: ["Kick"], base: 37, ours: 47 },
    { label: ["Crate to", "table"], base: 11, ours: 15 },
    { label: ["Under table", "retrieve"], base: 20, ours: 19 },
    { label: ["Pickup", "ground"], base: 13, ours: 20 },
    { label: ["Pickup", "table"], base: 37, ours: 30 },
    { label: ["Manip", "ground"], base: 50, ours: 54 },
    { label: ["Manip", "table"], base: 42, ours: 49 }
  ];

  // HumanoidArena in the same form.
  function arenaPairs() {
    return TASKS.map(function (t) { return { label: [t.label], base: t.b, ours: t.r }; });
  }

  var COL = { ink: "#1f2933", sub: "#4a5562", muted: "#5b6776", line: "#e3e7ec", ref: "#9aa5b1", base: "#7b8794",
              c: "#c4609a", cl: "#e4b7d2", j: "#4a3f9f", jl: "#aea9d4" };

  // ---------------------------------------------------------------- helpers
  function wilson(k, n) {
    var z = 1.959964, p = k / n, d = 1 + z * z / n;
    var c = (p + z * z / (2 * n)) / d;
    var h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
    return [Math.max(0, 100 * (c - h)), Math.min(100, 100 * (c + h))];
  }
  function pct(k, n) { return 100 * k / n; }
  function fmt(v, d) { return v.toFixed(d === undefined ? 1 : d); }
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    var e = document.createElementNS(NS, name);
    for (var a in attrs) { if (attrs.hasOwnProperty(a)) e.setAttribute(a, attrs[a]); }
    if (text !== undefined) e.textContent = text;
    return e;
  }

  var tip = document.getElementById("tip");
  function showTip(text, x, y) {
    if (!tip) return;
    tip.textContent = text;
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2));
    var top = y - h - 12; if (top < 8) top = y + 16;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hideTip() { if (tip) tip.hidden = true; }
  function hit(node, text) {
    node.setAttribute("class", "hit");
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", text);
    node.addEventListener("mousemove", function (ev) { showTip(text, ev.clientX, ev.clientY); });
    node.addEventListener("mouseleave", hideTip);
    node.addEventListener("focus", function () {
      var r = node.getBoundingClientRect(); showTip(text, r.left + r.width / 2, r.top);
    });
    node.addEventListener("blur", hideTip);
  }

  // ---------------------------------------------------------------- chart frame
  function frame(W, H, m) {
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "group" });
    var ph = H - m.t - m.b;
    function y(v) { return m.t + ph * (1 - v / 100); }
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      svg.appendChild(el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? COL.sub : COL.line, "stroke-width": 1 }));
      svg.appendChild(el("text", { x: m.l - 8, y: y(v) + 4.5, "text-anchor": "end", "font-size": 13, fill: COL.muted }, String(v)));
    });
    var yl = el("text", { x: 14, y: m.t + ph / 2, "text-anchor": "middle", "font-size": 13, fill: COL.sub,
                          transform: "rotate(-90 14 " + (m.t + ph / 2) + ")" }, "Success rate (%)");
    svg.appendChild(yl);
    return { svg: svg, y: y, y0: y(0) };
  }
  function bar(f, x, w, v, fill, stroke) {
    var top = f.y(v), h = Math.max(f.y0 - top, v > 0 ? 1 : 0);
    var a = { x: x, y: top, width: w, height: h, fill: fill };
    if (stroke) { a.stroke = stroke; a["stroke-width"] = 1.5; a.x = x + 0.75; a.width = w - 1.5; }
    var r = el("rect", a);
    if (v === 0) { // a zero is drawn as a thin line so that it is visible
      r = el("rect", { x: x, y: f.y0 - 2, width: w, height: 2, fill: stroke || fill });
    }
    f.svg.appendChild(r);
    return r;
  }
  function whisker(f, xc, lo, hi) {
    f.svg.appendChild(el("line", { x1: xc, x2: xc, y1: f.y(hi), y2: f.y(lo), stroke: COL.sub, "stroke-width": 1.5 }));
    f.svg.appendChild(el("line", { x1: xc - 4, x2: xc + 4, y1: f.y(hi), y2: f.y(hi), stroke: COL.sub, "stroke-width": 1.5 }));
    f.svg.appendChild(el("line", { x1: xc - 4, x2: xc + 4, y1: f.y(lo), y2: f.y(lo), stroke: COL.sub, "stroke-width": 1.5 }));
  }
  function label(f, xc, yy, text, opts) {
    opts = opts || {};
    f.svg.appendChild(el("text", { x: xc, y: yy, "text-anchor": "middle", "font-size": opts.size || 13.5,
      "font-weight": opts.bold ? 700 : 400, fill: opts.fill || COL.ink }, text));
  }
  function bracket(f, x1, x2, yy, text, dashed) {
    var a = { d: "M" + x1 + " " + (yy + 6) + " V" + yy + " H" + x2 + " V" + (yy + 6), fill: "none", stroke: COL.muted, "stroke-width": 1 };
    if (dashed) a["stroke-dasharray"] = "3 3";
    f.svg.appendChild(el("path", a));
    label(f, (x1 + x2) / 2, yy - 7, text, { fill: COL.muted, size: 13 });
  }

  // ---------------------------------------------------------------- per-task chart
  function drawTasks(box) {
    var W = 820, H = 410, m = { l: 50, r: 10, t: 58, b: 62 };
    var f = frame(W, H, m);
    var gw = 100, bw = 24, gap = 3, pad = (gw - 3 * bw - 2 * gap) / 2;
    var offs = [0, 0, 0, 38, 38, 38, 38];
    var xs = TASKS.map(function (t, i) { return m.l + 6 + i * gw + offs[i]; });

    bracket(f, xs[0] + pad - 4, xs[2] + gw - pad + 4, 22, "HOI");
    bracket(f, xs[3] + pad - 4, xs[6] + gw - pad + 4, 22, "HSI");

    TASKS.forEach(function (t, i) {
      var x0 = xs[i] + pad, xr = x0, xc = x0 + bw + gap, xj = x0 + 2 * (bw + gap);
      // reported π0.5
      {
        var rr = bar(f, xr, bw, t.ref, "#ffffff", COL.ref);
        hit(rr, "π0.5, reported · " + t.label + ": " + fmt(t.ref) + " % (benchmark paper, not run by us)");
        var inside = f.y0 - f.y(t.ref) >= 22;
        label(f, xr + bw / 2, inside ? f.y0 - 6 : f.y(t.ref) - 5, fmt(t.ref, 0), { fill: COL.muted, size: 12.5 });
        if (t.other) {
          var ty = f.y(t.other.v);
          var tk = el("line", { x1: xr - 3, x2: xr + bw + 3, y1: ty, y2: ty, stroke: COL.sub, "stroke-width": 2 });
          f.svg.appendChild(tk);
          label(f, xr + bw / 2, ty - 5, t.other.name, { fill: COL.sub, size: 12 });
          var th = el("rect", { x: xr - 3, y: ty - 16, width: bw + 6, height: 20, fill: "transparent" });
          f.svg.appendChild(th);
          hit(th, "Diffusion Policy, reported · " + t.label + ": " + fmt(t.other.v) + " % (benchmark paper, not run by us)");
        }
      }
      // ours
      [["j", xc, "Readout variant", COL.c], ["r", xj, "Ours", COL.j]].forEach(function (s) {
        var k = t[s[0]], v = pct(k, N), ci = wilson(k, N);
        var r = bar(f, s[1], bw, v, s[3]);
        whisker(f, s[1] + bw / 2, ci[0], ci[1]);
        label(f, s[1] + bw / 2, f.y(ci[1]) - 6, fmt(v, 0), { bold: true });
        hit(r, s[2] + " · " + t.label + (t.sub ? " (" + t.sub + ")" : "") + ": " + k + " of " + N + " = " + fmt(v) +
               " % (95 % interval " + fmt(ci[0]) + " to " + fmt(ci[1]) + ")");
      });
      label(f, xs[i] + gw / 2, f.y0 + 22, t.label, { size: 14.5, fill: COL.sub });
      if (t.sub) label(f, xs[i] + gw / 2, f.y0 + 40, t.sub, { size: 12, fill: COL.muted });
    });
    f.svg.setAttribute("aria-label", "Bar chart of success rate per task for the reported π0.5, the earlier readout variant and Ours. The numbers are in the table below the chart.");
    box.appendChild(f.svg);
  }

  // ---------------------------------------------------------------- suite chart
  function drawSuites(box) {
    var W = 340, H = 410, m = { l: 50, r: 8, t: 58, b: 62 };
    var f = frame(W, H, m);
    var gw = 132, bw = 30, gap = 4, pad = (gw - 3 * bw - 2 * gap) / 2;
    SUITES.forEach(function (s, i) {
      var x0 = m.l + 8 + i * gw + pad, xr = x0, xc = x0 + bw + gap, xj = x0 + 2 * (bw + gap);
      var rr = bar(f, xr, bw, s.ref, "#ffffff", COL.ref);
      hit(rr, "π0.5, reported · " + s.label + ": " + fmt(s.ref, 2) + " % (benchmark paper, not run by us)");
      label(f, xr + bw / 2, f.y0 - 6, fmt(s.ref, 0), { fill: COL.muted, size: 12.5 });
      [["j", xc, "Readout variant", COL.c], ["r", xj, "Ours", COL.j]].forEach(function (q) {
        var v = s[q[0]];
        var r = bar(f, q[1], bw, v, q[3]);
        hit(r, q[2] + " · " + s.label + ": " + fmt(v, 2) + " % (mean of the task rates)");
        label(f, q[1] + bw / 2, f.y(v) - 6, fmt(v, 0), { bold: true });
      });
      label(f, m.l + 8 + i * gw + gw / 2, f.y0 + 22, s.label, { size: 14.5, fill: COL.sub });
      label(f, m.l + 8 + i * gw + gw / 2, f.y0 + 40, s.sub, { size: 12, fill: COL.muted });
    });
    f.svg.setAttribute("aria-label", "Bar chart of suite averages for the reported π0.5, the earlier readout variant and Ours.");
    box.appendChild(f.svg);
  }

  // ---------------------------------------------------------------- paired card chart (GRAIL, HumanoidArena)
  // o.groups: { label, base, ours [, baseRate] }, successes out of 60; o.quoted: the baseline is a reported
  // rate (baseRate, %), drawn hollow and without an interval.
  function drawPairs(box, o) {
    var W = 820, H = 392, m = { l: 62, r: 12, t: 42, b: 64 };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "group" });
    var ph = H - m.t - m.b;
    function y(v) { return m.t + ph * (1 - v / 100); }
    var y0 = y(0), f = { svg: svg, y: y, y0: y0 };
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      svg.appendChild(el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? COL.sub : COL.line, "stroke-width": 1 }));
      svg.appendChild(el("text", { x: m.l - 8, y: y(v) + 4.5, "text-anchor": "end", "font-size": 13, fill: COL.muted }, v + "%"));
    });
    svg.appendChild(el("text", { x: 14, y: m.t + ph / 2, "text-anchor": "middle", "font-size": 13, fill: COL.sub,
                                 transform: "rotate(-90 14 " + (m.t + ph / 2) + ")" }, "Success rate"));
    function rbar(x, w, v, fill, stroke) {   // rounded at the data end, square on the baseline
      if (v === 0) { var z = el("rect", { x: x, y: y0 - 2, width: w, height: 2, fill: stroke || fill }); svg.appendChild(z); return z; }
      if (stroke) { x += 0.75; w -= 1.5; }
      var top = y(v), r = Math.max(0, Math.min(4, y0 - top));
      var p = el("path", { fill: fill, d: "M" + x + " " + y0 + " V" + (top + r) + " Q" + x + " " + top + " " + (x + r) + " " + top +
        " H" + (x + w - r) + " Q" + (x + w) + " " + top + " " + (x + w) + " " + (top + r) + " V" + y0 + " Z" });
      if (stroke) { p.setAttribute("stroke", stroke); p.setAttribute("stroke-width", 1.5); }
      svg.appendChild(p);
      return p;
    }
    function tick(xc, lo, hi) {
      svg.appendChild(el("line", { x1: xc, x2: xc, y1: y(hi), y2: y(lo), stroke: COL.ink, "stroke-width": 1.3 }));
    }
    function delta(d, digits) {
      var a = Math.abs(d).toFixed(digits);
      return (Number(a) === 0 ? "±" : d > 0 ? "+" : "−") + a;
    }
    var gw = 88, bw = 28, gap = 4, pad = (gw - 2 * bw - gap) / 2, shift = 38;
    var groups = o.groups.map(function (t) {
      return { label: t.label, n: N, base: t.base, ours: t.ours, rate: o.quoted ? t.baseRate : pct(t.base, N) };
    });
    var sum = { label: ["7-task", "average"], n: N * groups.length, base: 0, ours: 0, rate: 0, sum: true };
    groups.forEach(function (g) { sum.base += g.base; sum.ours += g.ours; sum.rate += g.rate / groups.length; });
    groups.push(sum);
    groups.forEach(function (g, i) {
      var gx = m.l + 6 + i * gw + (g.sum ? shift : 0), xb = gx + pad, xo = xb + bw + gap;
      var vb = g.rate, vo = pct(g.ours, g.n), cb = o.quoted ? null : wilson(g.base, g.n), co = wilson(g.ours, g.n);
      var name = g.label.join(" ");
      [[xb, g.base, vb, cb, o.base, o.quoted ? "#ffffff" : COL.base, o.quoted ? COL.ref : null],
       [xo, g.ours, vo, co, o.ours, COL.j, null]].forEach(function (q) {
        var r = rbar(q[0], bw, q[2], q[5], q[6]);
        if (!q[3]) { hit(r, q[4] + " · " + name + ": " + fmt(q[2]) + " % (benchmark paper, not run by us)"); return; }
        tick(q[0] + bw / 2, q[3][0], q[3][1]);
        hit(r, q[4] + " · " + name + ", " + o.cond + ": " + q[1] + " of " + g.n + " = " + fmt(q[2]) +
               " % (95 % interval " + fmt(q[3][0]) + " to " + fmt(q[3][1]) + ")");
      });
      var top = Math.min(cb ? y(cb[1]) : y(vb), y(co[1]));
      if (g.sum) {   // the level of Ours as a dashed line, and the step from the baseline to it
        svg.appendChild(el("line", { x1: gx + pad - 12, x2: gx + gw - pad + 12, y1: y(vo), y2: y(vo), stroke: COL.j,
                                     "stroke-width": 1.5, "stroke-dasharray": "5 4" }));
        var ax = xb + bw / 2 - 8, dy = y(vo) - y(vb), dir = dy < 0 ? -1 : 1;
        if (Math.abs(dy) >= 10) {
          svg.appendChild(el("line", { x1: ax, x2: ax, y1: y(vb), y2: y(vo) - dir * 5, stroke: COL.ink, "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
          svg.appendChild(el("path", { d: "M" + (ax - 4.5) + " " + (y(vo) - dir * 6) + " L" + ax + " " + y(vo) + " L" + (ax + 4.5) + " " + (y(vo) - dir * 6) + " Z", fill: COL.ink }));
        }
        label(f, gx + gw / 2, top - 9, delta(vo - vb, 1) + " pt", { bold: true, size: 14.5 });
      } else {
        label(f, gx + gw / 2, top - 8, delta(vo - vb, 0), { size: 13, fill: COL.sub });
      }
      g.label.forEach(function (line, j) { label(f, gx + gw / 2, y0 + 22 + 17 * j, line, { size: 14, fill: COL.sub, bold: !!g.sum }); });
    });
    svg.setAttribute("aria-label", o.aria + " The numbers are in the table above the chart.");
    box.appendChild(svg);
  }

  // ---------------------------------------------------------------- table
  function fillTable(table) {
    var body = table.tBodies[0];
    function cell(k) { return k + " <small>" + fmt(pct(k, N)) + "&nbsp;%</small>"; }
    TASKS.forEach(function (t) {
      var tr = document.createElement("tr");
      var name = t.label + (t.sub ? " <small>" + t.sub + "</small>" : "");
      tr.innerHTML = "<th scope=\"row\">" + name.replace("&", "&amp;") + "</th><td class=\"sub\">" + t.suite + "</td><td>" +
        fmt(t.ref) + "&nbsp;%" + "</td><td>" + cell(t.j) + "</td><td>" + cell(t.r) + "</td>";
      body.appendChild(tr);
    });
    SUITES.forEach(function (s) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<th scope=\"row\">" + s.label + "</th><td class=\"sub\">" + s.sub + "</td><td>" + fmt(s.ref, 2) + "&nbsp;%</td><td>" +
        fmt(s.j, 2) + "&nbsp;%" + "</td><td>" +
        fmt(s.r, 2) + "&nbsp;%" + "</td>";
      body.appendChild(tr);
    });
  }

  // ---------------------------------------------------------------- video playback
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = null;
  if ("IntersectionObserver" in window && !reduce) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.35) {
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { threshold: [0, 0.35, 0.7] });
  }
  function watch(video) {
    if (io) { io.observe(video); } else { video.controls = true; video.preload = "metadata"; }
  }
  Array.prototype.forEach.call(document.querySelectorAll(".tile video"), watch);

  // ---------------------------------------------------------------- task browser
  function clipFigure(kind, c) {
    var fig = document.createElement("figure"); fig.className = "clip";
    var v = document.createElement("video");
    v.muted = true; v.loop = true; v.controls = true; v.playsInline = true; v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.poster = "static/images/posters/" + c.file + ".jpg?v=r4";
    v.src = "static/videos/rollouts/" + c.file + ".mp4?v=r4";
    v.setAttribute("aria-label", (kind === "ok" ? "Success: " : "Failure: ") + c.note);
    var cap = document.createElement("figcaption");
    var b = document.createElement("span"); b.className = "badge " + kind;
    b.textContent = kind === "ok" ? "success" : c.reason;
    cap.appendChild(b); cap.appendChild(document.createTextNode(c.note));
    fig.appendChild(v); fig.appendChild(cap);
    return fig;
  }
  function showTask(panel, tabs, idx) {
    var t = CLIPS[idx];
    Array.prototype.forEach.call(panel.querySelectorAll("video"), function (v) { if (io) io.unobserve(v); v.pause(); });
    panel.textContent = "";
    var head = document.createElement("div"); head.className = "pair-head";
    var q = document.createElement("q"); q.textContent = t.text;
    var s = document.createElement("span"); s.textContent = "Ours, 60 episodes · " + t.counts + " · time limit " + t.limit;
    head.appendChild(q); head.appendChild(s); panel.appendChild(head);
    var a = clipFigure("ok", t.ok), b = clipFigure("no", t.no);
    panel.appendChild(a); panel.appendChild(b);
    Array.prototype.forEach.call(panel.querySelectorAll("video"), watch);
    Array.prototype.forEach.call(tabs.children, function (btn, i) {
      btn.setAttribute("aria-selected", i === idx ? "true" : "false");
      btn.tabIndex = i === idx ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", "tab-" + t.key);
  }
  function buildTabs() {
    var tabs = document.getElementById("task-tabs"), panel = document.getElementById("task-panel");
    if (!tabs || !panel) return;
    CLIPS.forEach(function (t, i) {
      var b = document.createElement("button");
      b.type = "button"; b.id = "tab-" + t.key; b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", "task-panel"); b.textContent = t.label;
      b.addEventListener("click", function () { showTask(panel, tabs, i); });
      b.addEventListener("keydown", function (ev) {
        var d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var n = (i + d + CLIPS.length) % CLIPS.length;
        showTask(panel, tabs, n); tabs.children[n].focus(); ev.preventDefault();
      });
      tabs.appendChild(b);
    });
    showTask(panel, tabs, 3); // OpenDoor first: the example used in the method figure
  }

  // ---------------------------------------------------------------- BibTeX copy
  function bindCopy() {
    var btn = document.getElementById("copy-bib"), pre = document.getElementById("bib-text");
    if (!btn || !pre || !navigator.clipboard) { if (btn) btn.hidden = true; return; }
    btn.addEventListener("click", function () {
      navigator.clipboard.writeText(pre.textContent).then(function () {
        btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1600);
      });
    });
  }

  // ---------------------------------------------------------------- start
  var a = document.getElementById("chart-tasks"), b = document.getElementById("chart-suites"), t = document.getElementById("table-tasks");
  if (a) drawTasks(a);
  if (b) drawSuites(b);
  if (t) fillTable(t);
  var gb = document.getElementById("chart-grail");
  if (gb) drawPairs(gb, { groups: GRAIL, base: "π0.5, our own run", ours: "Ours", cond: "unseen object placements",
    aria: "Bar chart of success rate on seven GRAIL tasks and their average, unseen object placements, for our own π0.5 and Ours." });
  var ab = document.getElementById("chart-arena");
  if (ab) drawPairs(ab, { groups: arenaPairs(), base: "our own π0.5", ours: "Ours", cond: "base test",
    aria: "Bar chart of success rate on the seven HumanoidArena tasks and their average, for our own π0.5 and Ours." });
  buildTabs();
  bindCopy();
  window.addEventListener("scroll", hideTip, { passive: true });
})();
