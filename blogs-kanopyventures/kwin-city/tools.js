/* KWIN City toolkit: calculators, checklist and corridor map. No external libraries. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  var WA = 'https://wa.me/919120825825?text=';

  function rs(n) { return '₹ ' + nf.format(Math.round(isFinite(n) ? n : 0)); }
  function words(n) {
    n = Math.abs(n);
    if (n >= 1e7) return (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' crore';
    if (n >= 1e5) return (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh';
    return nf.format(Math.round(n));
  }
  function short(n) { return n >= 1e7 ? (n / 1e7).toFixed(2) + 'Cr' : (n / 1e5).toFixed(1) + 'L'; }
  function pct(n, d) { return (isFinite(n) ? n : 0).toFixed(d == null ? 1 : d) + '%'; }
  function num(el) { var v = parseFloat(String(el.value).replace(/,/g, '')); return isFinite(v) ? v : 0; }
  function tidy(n, d) { return String(+(n).toFixed(d == null ? 4 : d)); }

  // animated number: tweens from the last shown value to the new one
  function show(el, to, fmt) {
    if (!el) return;
    var from = el._v == null ? 0 : el._v; el._v = to;
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 600;
    cancelAnimationFrame(el._r);
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) el._r = requestAnimationFrame(step);
    })(t0);
  }

  var used = {};
  function track(tool) {
    if (used[tool]) return; used[tool] = 1;
    if (window.gtag) gtag('event', 'tool_used', { tool: tool, page_path: location.pathname });
  }
  function setWA(text) { $$('a.wa-share').forEach(function (a) { a.href = WA + encodeURIComponent(text); }); }

  // reveal on scroll
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else { $$('.rv').forEach(function (el) { el.classList.add('in'); }); }

  function pctOf(sl) { var lo = +sl.min, hi = +sl.max; return Math.max(0, Math.min(100, (sl.value - lo) / (hi - lo) * 100)); }
  function paint(sl) { sl.style.setProperty('--p', pctOf(sl) + '%'); }
  function setSticky(a, b) { var A = $('#st-a'), Bb = $('#st-b'); if (A) A.textContent = a; if (Bb) Bb.textContent = b; }
  // sliders stay in step with the number boxes
  $$('input.sl').forEach(function (sl) {
    var id = sl.getAttribute('data-for'), box = id && $('#' + id);
    paint(sl);
    if (box) {
      sl.addEventListener('input', function () { box.value = sl.value; paint(sl); box.dispatchEvent(new Event('input', { bubbles: true })); });
      box.addEventListener('input', function () { sl.value = box.value; paint(sl); });
    } else { sl.addEventListener('input', function () { paint(sl); }); }
  });
  // plain words under big money boxes
  $$('[data-words]').forEach(function (w) {
    var box = $('#' + w.getAttribute('data-words'));
    function f() { var v = num(box); w.textContent = v >= 1e5 ? '₹ ' + words(v) : ''; }
    box.addEventListener('input', f); f();
  });

  var tool = document.body.getAttribute('data-tool');

  /* ---------- plot cost + EMI ---------- */
  function initCost() {
    var f = {}; ['area', 'rate', 'guid', 'other', 'sd', 'cess', 'reg', 'ltv', 'int', 'yrs'].forEach(function (k) { f[k] = $('#' + k); });
    var cols = ['#0A7B6E', '#C9963A', '#7a4fa3', '#9aa7a1'];
    function calc() {
      var area = num(f.area), rate = num(f.rate), price = area * rate;
      var base = Math.max(price, area * num(f.guid));
      var auto = base <= 2000000 ? 2 : base <= 4500000 ? 3 : 5;
      var sdPct = f.sd.value === '' ? auto : num(f.sd);
      var sd = base * sdPct / 100, cess = sd * num(f.cess) / 100, reg = base * num(f.reg) / 100, other = num(f.other);
      var total = price + sd + cess + reg + other;
      var loan = price * Math.min(100, num(f.ltv)) / 100, r = num(f.int) / 1200, n = Math.round(num(f.yrs) * 12);
      var emi = 0;
      if (loan > 0 && n > 0) emi = r > 0 ? loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : loan / n;
      var tint = emi * n - loan;
      f.sd.placeholder = 'Auto: ' + auto + '%';
      show($('#o-total'), total, rs);
      $('#o-totw').textContent = total > 0 ? words(total) + ' all in' : 'Enter your plot details';
      show($('#o-price'), price, rs); show($('#o-duty'), sd + cess, rs); show($('#o-reg'), reg, rs); show($('#o-other'), other, rs);
      show($('#o-psf'), area > 0 ? total / area : 0, rs);
      $('#o-extra').textContent = price > 0 ? pct((total - price) / price * 100) + ' on top of the price' : '';
      $('#o-base').textContent = base > price ? 'Duty is charged on the guidance value, which is higher than your price.' : 'Duty is charged on your price. Add the guidance value to check.';
      show($('#o-loan'), loan, rs); show($('#o-emi'), emi, rs); show($('#o-int'), tint, rs);
      show($('#o-down'), total - loan, rs);
      var parts = [price, sd + cess, reg, other], sum = total || 1, off = 0;
      $$('#donut circle.seg').forEach(function (c, i) {
        var p = parts[i] / sum * 100;
        c.style.strokeDasharray = p + ' ' + (100 - p);
        c.style.strokeDashoffset = -off; off += p;
        c.style.stroke = cols[i];
      });
      $$('#legend li b').forEach(function (b, i) { b.textContent = pct(parts[i] / sum * 100, 0); });
      setWA('Hi Kanopy, I used the KWIN City plot cost calculator. Plot ' + nf.format(area) + ' sq ft at Rs ' + nf.format(rate) + ' per sq ft. All in cost about ' + rs(total) + ' and EMI about ' + rs(emi) + '. Can you help me with plots near KWIN City?');
      setSticky(rs(total), rs(emi));
      track('plot-cost');
    }
    Object.keys(f).forEach(function (k) { f[k].addEventListener('input', calc); });
    calc();
  }

  /* ---------- returns ---------- */
  function initReturns() {
    var f = {}; ['price', 'buy', 'sell', 'yrs', 'hold', 'g1', 'g2', 'g3'].forEach(function (k) { f[k] = $('#' + k); });
    var cols = ['#9aa7a1', '#0A7B6E', '#C9963A'], names = ['Slow', 'Steady', 'Strong'];
    var W = 640, H = 320, L = 92, R = 14, T = 16, B = 34;
    function calc() {
      var P = num(f.price), b = num(f.buy) / 100, s = num(f.sell) / 100, n = Math.max(1, Math.round(num(f.yrs))), hold = num(f.hold);
      $('#yrsv').textContent = n + (n === 1 ? ' year' : ' years');
      var out = [], maxV = P * (1 + b), minV = P * 0.9;
      [1, 2, 3].forEach(function (k, i) {
        var g = num(f['g' + k]) / 100, V = P * Math.pow(1 + g, n), net = V * (1 - s) - hold * n, cost = P * (1 + b), gain = net - cost;
        var ann = cost > 0 && net > 0 ? Math.pow(net / cost, 1 / n) - 1 : -1;
        out.push({ g: g, V: V, gain: gain, ann: ann, pts: Array.apply(null, Array(n + 1)).map(function (_, t) { return P * Math.pow(1 + g, t); }) });
        maxV = Math.max(maxV, V);
        show($('#s' + k + 'v'), V, rs); show($('#s' + k + 'g'), gain, function (x) { return (x < 0 ? '-' : '+') + rs(Math.abs(x)); });
        $('#s' + k + 'a').textContent = (ann * 100).toFixed(1) + '% a year after all costs';
      });
      var be = P > 0 ? (Math.pow((1 + b) / (1 - s), 1 / n) - 1) * 100 : 0;
      show($('#o-be'), be, function (x) { return x.toFixed(1) + '%'; });
      $('#o-bew').textContent = 'a year just to get your money back after buying and selling costs over ' + n + (n === 1 ? ' year' : ' years');
      // chart
      var span = (maxV - minV) || 1, x = function (t) { return L + (W - L - R) * t / n; }, y = function (v) { return T + (H - T - B) * (1 - (v - minV) / span); };
      var svg = '';
      for (var i = 0; i <= 4; i++) { var gv = minV + span * i / 4, gy = y(gv); svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + short(gv) + '</text>'; }
      var step = n > 10 ? 2 : 1;
      for (var t = 0; t <= n; t += step) svg += '<text x="' + x(t) + '" y="' + (H - 8) + '" text-anchor="middle">' + t + 'y</text>';
      var beY = y(P * (1 + b) / (1 - s));
      svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + beY + '" y2="' + beY + '" stroke="#c0392b" stroke-width="1.5" stroke-dasharray="5 5"/><text x="' + (L + 8) + '" y="' + (beY - 8) + '" text-anchor="start" style="fill:#c0392b">break even</text>';
      out.forEach(function (o, i) {
        var d = o.pts.map(function (v, t) { return (t ? 'L' : 'M') + x(t).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
        svg += '<path class="ln" d="' + d + '" stroke="' + cols[i] + '" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:' + (reduce ? 0 : 1) + '" data-l="1"/>';
      });
      var ch = $('#chart'); ch.innerHTML = svg;
      if (!reduce) requestAnimationFrame(function () { requestAnimationFrame(function () { $$('#chart path.ln').forEach(function (p, i) { p.style.transition = 'stroke-dashoffset 1.1s ' + (i * .15) + 's ease'; p.style.strokeDashoffset = 0; }); }); });
      setWA('Hi Kanopy, I tried the KWIN City plot returns calculator for a plot worth ' + rs(P) + ' held for ' + n + ' years. I would like to talk through realistic numbers for plots near KWIN City.');
      setSticky(be.toFixed(1) + '% a year', rs(out[1].V));
      track('plot-returns');
    }
    Object.keys(f).forEach(function (k) { f[k].addEventListener('input', calc); });
    calc();
  }

  /* ---------- area converter ---------- */
  function initConv() {
    var U = { sqft: 1, sqm: 10.7639104, sqyd: 9, gunta: 1089, cent: 435.6, acre: 43560, ha: 107639.104 };
    var ins = {}; Object.keys(U).forEach(function (k) { ins[k] = $('#u-' + k); });
    function setAll(sqft, skip) {
      Object.keys(U).forEach(function (k) { if (k !== skip) ins[k].value = sqft ? tidy(sqft / U[k], k === 'sqft' || k === 'sqm' || k === 'sqyd' ? 2 : 4) : ''; });
      var fill = Math.min(100, sqft / 43560 * 100);
      $('#acrebar').style.width = fill + '%';
      $('#acretxt').textContent = sqft ? tidy(sqft / 43560, 4) + ' acre, which is ' + tidy(sqft / 1089, 2) + ' guntas' : 'Type an area in any box';
      $$('.sz').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-sqft') === sqft); });
      setWA('Hi Kanopy, I am looking at a plot of ' + tidy(sqft, 2) + ' sq ft (' + tidy(sqft / 1089, 2) + ' guntas) near KWIN City. Can you share options?');
      setSticky(nf.format(Math.round(sqft)) + ' sq ft', tidy(sqft / 1089, 2));
      track('area-converter');
    }
    Object.keys(U).forEach(function (k) {
      ins[k].addEventListener('input', function () { setAll(num(ins[k]) * U[k], k); });
    });
    $$('.sz').forEach(function (b) { b.addEventListener('click', function () { setAll(+b.getAttribute('data-sqft'), null); }); });
    ins.sqft.value = 1200; setAll(1200, 'sqft');
  }

  /* ---------- checklist ---------- */
  function initChecklist() {
    var key = 'kv-kwin-checklist', boxes = $$('.cl input'), saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
    var C = 2 * Math.PI * 52;
    function update() {
      var done = boxes.filter(function (b) { return b.checked; }).length, total = boxes.length, p = done / total;
      $('#ring-fg').style.strokeDashoffset = C * (1 - p);
      $('#ring-fg').style.stroke = p === 1 ? '#C9963A' : '';
      show($('#ring-n'), Math.round(p * 100), function (x) { return Math.round(x) + '%'; });
      $('#cl-sum').textContent = done + ' of ' + total + ' checks done' + (done === total ? '. Well done. Ask your lawyer for a final review before you pay.' : '. Finish them all before you pay any token amount.');
      var left = boxes.filter(function (b) { return !b.checked; }).map(function (b) { return $('b', b.parentNode).textContent; }).slice(0, 5);
      setWA('Hi Kanopy, I am using the KWIN City plot buyer checklist (' + done + ' of ' + total + ' done). ' + (left.length ? 'Still open: ' + left.join('; ') + '. ' : '') + 'Can your team help me verify a plot near KWIN City?');
      try { var o = {}; boxes.forEach(function (b) { if (b.checked) o[b.id] = 1; }); localStorage.setItem(key, JSON.stringify(o)); } catch (e) {}
      setSticky(Math.round(p * 100) + '%', done + ' of ' + total);
      track('buyer-checklist');
    }
    boxes.forEach(function (b) { if (saved[b.id]) b.checked = true; b.addEventListener('change', update); });
    var reset = $('#cl-reset'); if (reset) reset.addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); update(); });
    update();
  }

  /* ---------- corridor map (Leaflet + OpenStreetMap) ---------- */
  function initMap() {
    var raw = $('#mapdata'); if (!raw || !window.L) return;
    var D = JSON.parse(raw.textContent), K = D.kwin, P = D.places, ids = Object.keys(P).sort(function (a, b) { return P[a].road - P[b].road; });
    var map = L.map('lmap', { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView(K, 10);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    function icon(label, cls) { return L.divIcon({ className: 'pm ' + (cls || ''), html: '<span class="pin"><i></i><b>' + label + '</b></span>', iconSize: [0, 0] }); }
    var markers = {};
    var kw = L.marker(K, { icon: icon('KWIN City', 'kw'), zIndexOffset: 1000, keyboard: true, title: 'KWIN City' }).addTo(map);
    kw.on('click', function () { pick('kwin', true); });
    ids.forEach(function (id) {
      var m = L.marker(P[id].ll, { icon: icon(P[id].n), title: P[id].n }).addTo(map);
      m.on('click', function () { pick(id, true); });
      markers[id] = m;
    });
    var rings = L.layerGroup(), strr = L.layerGroup(), route = L.layerGroup().addTo(map);
    [10, 25, 50].forEach(function (km) {
      L.circle(K, { radius: km * 1000, color: '#C9963A', weight: 1.5, dashArray: '6 7', fill: false, interactive: false }).addTo(rings);
      var lat = K[0] + km / 111.2;
      L.marker([lat, K[1]], { interactive: false, icon: L.divIcon({ className: 'ringlbl', html: '<b>' + km + ' km</b>', iconSize: [0, 0] }) }).addTo(rings);
    });
    rings.addTo(map);
    var sp = ['dabaspet', 'doddaballapur', 'devanahalli', 'hoskote'].map(function (k) { return P[k].ll; });
    L.polyline(sp, { color: '#0D9E8D', weight: 4, opacity: .9, dashArray: '2 9', lineCap: 'round', interactive: false }).addTo(strr);
    strr.addTo(map);
    var all = L.latLngBounds([K]); ids.forEach(function (id) { all.extend(P[id].ll); });
    function fit() { map.fitBounds(all, { padding: [30, 30] }); }
    fit();
    var cards = $$('.mapcard[data-for]'), btns = $$('.pills button, .dt button'), order = ['kwin'].concat(ids), timer;
    function pick(id, manual) {
      route.clearLayers();
      markers && Object.keys(markers).forEach(function (k) { markers[k].getElement() && markers[k].getElement().classList.toggle('sel', k === id); });
      btns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-id') === id); });
      cards.forEach(function (c) { var on = c.getAttribute('data-for') === id; c.hidden = !on; if (on) { c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap'); } });
      if (id === 'kwin') { map.flyTo(K, 11, { duration: .9 }); }
      else {
        var r = P[id], line = L.polyline([K].concat(r.geo, [r.ll]), { color: '#0A7B6E', weight: 6, opacity: .95, lineJoin: 'round' }).addTo(route);
        L.polyline([K].concat(r.geo, [r.ll]), { color: '#fff', weight: 2, opacity: .85, dashArray: '1 10', lineCap: 'round' }).addTo(route);
        line.bindTooltip(r.road + ' km  ·  ' + r.min + ' min', { permanent: true, direction: 'center', className: 'rt', opacity: 1 }).openTooltip();
        map.flyToBounds(line.getBounds(), { padding: [50, 50], duration: .9, maxZoom: 12 });
      }
      if (manual) { stop(); track('corridor-map'); }
    }
    function stop() { clearInterval(timer); timer = null; var t = $('#tour'); if (t) t.textContent = 'Play the tour'; }
    btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-id'), true); var m = $('#lmap'); if (m && m.getBoundingClientRect().top < 0) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); });
    function tog(btn, layer) { btn.addEventListener('click', function () { var on = btn.classList.toggle('on'); on ? layer.addTo(map) : map.removeLayer(layer); }); }
    tog($('#t-rings'), rings); tog($('#t-strr'), strr);
    $('#t-fit').addEventListener('click', function () { route.clearLayers(); fit(); });
    var tour = $('#tour');
    tour.addEventListener('click', function () {
      if (timer) { stop(); return; }
      var i = 0; tour.textContent = 'Pause the tour'; track('corridor-map'); pick(order[0]);
      timer = setInterval(function () { i = (i + 1) % order.length; pick(order[i]); }, 4200);
    });
    pick('kwin');
    setTimeout(function () { map.invalidateSize(); fit(); }, 300);
    setWA('Hi Kanopy, I was looking at your KWIN City location map and want to know which plots are close to KWIN City, the STRR and the airport side.');
  }

  var inits = { cost: initCost, returns: initReturns, converter: initConv, checklist: initChecklist, map: initMap };
  if (inits[tool]) inits[tool]();
})();
