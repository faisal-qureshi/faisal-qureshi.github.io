/* Map of the archive: every post is a dot, every link between posts is a line. Static layout computed once in the browser. */
(function () {
  var D = window.EP_MAP, cv = document.getElementById('map');
  if (!D || !cv) return;
  var N = D.n, L = D.e, ctx = cv.getContext('2d'), tip = document.getElementById('maptip');
  var secs = D.s || [];
  var dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, sc = 1, ox = 0, oy = 0, hov = -1, last = -1;
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var anc = {}; secs.forEach(function (s, i) { var a = i / secs.length * 6.283 + .6; anc[s] = [Math.cos(a) * 190, Math.sin(a) * 140]; });
  N.forEach(function (n) { var a = anc[n.s] || [0, 0]; n.x = a[0] + (rnd() - .5) * 120; n.y = a[1] + (rnd() - .5) * 120; n.vx = 0; n.vy = 0; n.r = 3 + Math.min(6, Math.sqrt(n.d)) * 1.1; n.nb = []; });
  L.forEach(function (e) { N[e[0]].nb.push(e[1]); N[e[1]].nb.push(e[0]); });
  var T = 300;
  for (var it = 0; it < T; it++) {
    var a = 1 - it / T, i, j, n, m, dx, dy, d2, f;
    for (i = 0; i < N.length; i++) for (j = i + 1; j < N.length; j++) {
      n = N[i]; m = N[j]; dx = n.x - m.x; dy = n.y - m.y; d2 = dx * dx + dy * dy + 40; f = 900 * a / d2;
      n.vx += dx * f; n.vy += dy * f; m.vx -= dx * f; m.vy -= dy * f;
    }
    L.forEach(function (e) {
      var p = N[e[0]], q = N[e[1]], ddx = q.x - p.x, ddy = q.y - p.y, dd = Math.sqrt(ddx * ddx + ddy * ddy) + .01, k = (dd - 55) * .012;
      p.vx += ddx / dd * k; p.vy += ddy / dd * k; q.vx -= ddx / dd * k; q.vy -= ddy / dd * k;
    });
    N.forEach(function (n) {
      var c = anc[n.s] || [0, 0];
      n.vx += (c[0] - n.x) * .004 - n.x * .0008; n.vy += (c[1] - n.y) * .004 - n.y * .0008;
      n.x += n.vx * .5; n.y += n.vy * .5; n.vx *= .82; n.vy *= .82;
    });
  }
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function fit() {
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    N.forEach(function (n) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
    sc = Math.min((W - 60) / (x1 - x0 || 1), (H - 60) / (y1 - y0 || 1)); ox = W / 2 - (x0 + x1) / 2 * sc; oy = H / 2 - (y0 + y1) / 2 * sc; draw();
  }
  function px(n) { return [n.x * sc + ox, n.y * sc + oy]; }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var gold = css('--gold'), line = css('--muted'), col = {}; secs.forEach(function (s) { col[s] = css('--c-' + s) || css('--ten'); });
    var hn = hov >= 0 ? N[hov].nb : [];
    ctx.lineWidth = 1;
    L.forEach(function (e) {
      var p = px(N[e[0]]), q = px(N[e[1]]), on = hov >= 0 && (e[0] === hov || e[1] === hov);
      ctx.globalAlpha = on ? .9 : (hov >= 0 ? .08 : .28); ctx.strokeStyle = on ? gold : line; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    });
    N.forEach(function (n, i) {
      var p = px(n), on = i === hov, nb = hn.indexOf(i) >= 0;
      ctx.globalAlpha = hov >= 0 && !on && !nb ? .25 : 1; ctx.fillStyle = on ? gold : (col[n.s] || line);
      ctx.beginPath(); ctx.arc(p[0], p[1], n.r * (on ? 1.5 : 1), 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function pick(x, y) {
    var best = -1, bd = 1e9;
    N.forEach(function (n, i) { var p = px(n), d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y), r = Math.max(14, n.r * sc * 0 + 14); if (d < r * r && d < bd) { bd = d; best = i; } });
    return best;
  }
  function set(i) {
    if (i === hov) return; hov = i; draw();
    if (i >= 0) { tip.textContent = N[i].t; tip.classList.add('on'); } else tip.classList.remove('on');
  }
  function xy(ev) { var r = cv.getBoundingClientRect(), t = ev.touches ? ev.touches[0] : ev; return [t.clientX - r.left, t.clientY - r.top]; }
  cv.addEventListener('mousemove', function (e) { var p = xy(e); set(pick(p[0], p[1])); });
  cv.addEventListener('mouseleave', function () { set(-1); });
  cv.addEventListener('click', function (e) { var p = xy(e), i = pick(p[0], p[1]); if (i >= 0) location.href = N[i].u; });
  cv.addEventListener('touchstart', function (e) {
    var p = xy(e), i = pick(p[0], p[1]);
    if (i >= 0 && i === last) { location.href = N[i].u; return; }
    last = i; set(i); if (i >= 0) e.preventDefault();
  }, { passive: false });
  window.addEventListener('resize', fit);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  fit();
})();
