/* DUET-VLA project page: tab lists marked data-tabs (the benchmark switch in #benchmarks). Each [role="tab"] button
   shows the panel named by its aria-controls and hides the others. Without JavaScript every panel stays visible.
   A link to an element inside a hidden panel opens that panel. Videos in a hidden panel pause by themselves
   (main.js plays tile videos only while they are on screen). */
(function () {
  "use strict";
  Array.prototype.forEach.call(document.querySelectorAll("[data-tabs]"), function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    if (panels.some(function (p) { return !p; })) return;

    function pick(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(i); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        pick((i + d + tabs.length) % tabs.length, true);
      });
    });

    function fromHash() {
      var id = window.location.hash.slice(1), target = id && document.getElementById(id);
      if (!target) return;
      panels.forEach(function (p, i) {
        if (p.contains(target) && p.hidden) { pick(i); target.scrollIntoView(); }
      });
    }

    pick(0);
    fromHash();
    window.addEventListener("hashchange", fromHash);
  });
})();
