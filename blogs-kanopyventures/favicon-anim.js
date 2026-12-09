/* Kanopy Ventures animated favicon: a soft light sweeps across the KV every few seconds.
   Static /favicon.svg stays as the fallback. Pauses when the tab is hidden or the visitor prefers reduced motion. */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var K = new Path2D("M79.51,49.71l.49,138.57L215.64,49.71h58.62L121.19,207.16l155.01,161.33h-62.5c-38.31-38.23-75.13-78.06-112.86-116.78-3.21-3.3-17.45-18.61-19.9-19.83-1.6-.79-1.44,1.73-1.44,2.41v130.81c0,.49,1.53,2.04.97,3.39h-47.48V49.71h46.52Z"), V = new Path2D("M288,49.71 h57.6 l82.4,237 l82.4,-237 h57.6 l-112,318.78 h-56 z");
  var S = 64, c = document.createElement("canvas"), x = c.getContext("2d");
  var L = document.createElement("canvas"), l = L.getContext("2d");
  c.width = c.height = L.width = L.height = S;
  var link = document.querySelector('link[rel="icon"][type="image/svg+xml"]') || document.querySelector('link[rel~="icon"]');
  var png = document.createElement("link"); png.rel = "icon"; png.type = "image/png"; png.sizes = "64x64";
  function frame(t) {                       // t from 0 to 1 is the sweep, anything else is rest
    x.clearRect(0, 0, S, S);
    x.fillStyle = "#331B31"; x.beginPath(); x.roundRect(0, 0, S, S, 14); x.fill();
    l.clearRect(0, 0, S, S); l.save();
    l.translate(3.45, 12.15); l.scale(.095, .095); l.translate(0, 0);
    l.fillStyle = "#E8D5B5"; l.fill(K); l.fill(V); l.restore();
    if (t >= 0 && t <= 1) {
      l.globalCompositeOperation = "source-atop";
      var p = -20 + t * (S + 40), g = l.createLinearGradient(p - 14, 0, p + 14, S);
      g.addColorStop(0, "rgba(255,247,254,0)"); g.addColorStop(.5, "rgba(255,247,254,.95)"); g.addColorStop(1, "rgba(255,247,254,0)");
      l.fillStyle = g; l.fillRect(0, 0, S, S); l.globalCompositeOperation = "source-over";
    }
    x.drawImage(L, 0, 0);
    png.href = c.toDataURL("image/png");
    if (!png.parentNode) { if (link) link.parentNode.insertBefore(png, link.nextSibling); else document.head.appendChild(png); if (link) link.remove(); }
  }
  var timer = null;
  function sweep() {
    var n = 0, total = 14;
    (function step() { frame(n / total); if (++n <= total) timer = setTimeout(step, 70); else { frame(-1); timer = setTimeout(sweep, 4200); } })();
  }
  frame(-1); timer = setTimeout(sweep, 1200);
  document.addEventListener("visibilitychange", function () {
    clearTimeout(timer);
    if (document.hidden) { frame(-1); timer = setTimeout(sweep, 600); } else { timer = setTimeout(sweep, 400); }
  });
})();
