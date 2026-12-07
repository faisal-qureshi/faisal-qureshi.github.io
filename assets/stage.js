/* The one shared base for every animated canvas (home hero, photo header, page banners). It owns:
   sizing, the frame loop (paused off-screen and on a hidden tab), reduced motion, mouse and touch,
   and the effects the visitor sees: drifting sparks that rush to the finger, a ripple and burst on every
   tap, and a glow that follows a drag. A scene only draws itself.

   EPStage(host, canvas, scene) with scene = {
     resize(stage)      the size changed: set up again (stage.W, stage.H, stage.dpr)
     draw(t, dt, stage) draw one frame (the context transform is already set to CSS pixels)
     colors()           [accent, second]: the effect colours
     light()            true when the background is light
     press(x, y)        optional: a tap or click
     theme()            optional: the light/dark button was used }

   Helpers for scenes: stage.pull(point, i, force) gathers a point round the finger, stage.near(x, y, r) says
   how close the finger is (0..1), stage.warp(x, y) bends a background dot toward it, stage.rgba(colour, alpha).
   Settings (banner.yaml): motion_speed, reaction, reaction_strength, max_fps.
   All listeners are passive and nothing is prevented, so scrolling and pinch-zoom work as before. */
window.EPStage = (function () {
  'use strict';
  var TAU = Math.PI * 2, LINGER = 1600, RIPPLE = 0.9;

  function Stage(host, canvas, scene) {
    var cf = window.EP_B || {};
    this.host = host; this.canvas = canvas; this.scene = scene; this.g = canvas.getContext('2d');
    this.still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.speed = cf.motion_speed == null ? 1 : cf.motion_speed;
    this.react = cf.reaction === false ? 0 : (cf.reaction_strength == null ? 1 : cf.reaction_strength);
    this.frameMs = 1000 / (cf.max_fps || 30);
    this.ptr = { x: 0, y: 0, on: false, k: 0, gx: 0, gy: 0 };   /* k: how strongly the finger is felt, eased 0..1 */
    this.W = this.H = 0; this.t = 0; this.clock = 0; this.last = 0; this.running = false; this.visible = true;
    this.motes = []; this.sparks = []; this.ripples = []; this.trail = []; this.cache = {};
    this.listen();
    this.fit();
  }

  var P = Stage.prototype;

  /* ----- size and loop ----- */
  P.fit = function () {
    var b = this.canvas.getBoundingClientRect(), W = Math.round(b.width), H = Math.round(b.height);
    if (!W || !H || (W === this.W && H === this.H)) return;      /* a phone's moving address bar must not restart the scene */
    this.W = W; this.H = H; this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.z = Math.max(1, Math.min(1.7, W / 700));               /* effects grow with a wide canvas */
    this.canvas.width = W * this.dpr; this.canvas.height = H * this.dpr;
    this.seedMotes(); this.scene.resize(this);
    if (this.still) this.drawStill();
  };
  P.paint = function (dt) {
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scene.draw(this.t, dt, this);
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };
  P.drawStill = function () { for (var i = 0; i < 40; i++) { this.t = 3 + i * 0.03; this.paint(0.03); } };
  P.start = function () {
    var self = this;
    if (this.running || this.still || !this.visible || document.hidden) return;
    this.running = true; this.last = 0;
    var tick = function (ts) {
      if (!self.running) return;
      self.raf = requestAnimationFrame(tick);
      if (self.last && ts - self.last < self.frameMs - 3) return;
      var real = Math.min(0.1, (ts - self.last) / 1000 || 0.033), dt = real * self.speed;
      self.last = ts; self.clock += real; self.t += dt;
      self.feel(real);
      self.paint(dt);
      self.effects(real);
    };
    this.raf = requestAnimationFrame(tick);
  };
  P.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };

  /* ----- the visitor: mouse and pen use pointer events; fingers use touch events, because the browser
     cancels pointer events as soon as the page starts to scroll ----- */
  P.listen = function () {
    var self = this, host = this.host, timer, passive = { passive: true };
    function at(p, pressed) {
      if (!self.react) return;
      clearTimeout(timer);
      var b = self.canvas.getBoundingClientRect(), s = self.ptr, x = p.clientX - b.left, y = p.clientY - b.top;
      if (!s.on) { s.gx = x; s.gy = y; }
      s.x = x; s.y = y; s.on = true;
      self.trail.push({ x: x, y: y, t: self.clock });
      if (self.trail.length > 24) self.trail.shift();
      if (pressed) self.tap(x, y);
    }
    function release(wait) { clearTimeout(timer); timer = setTimeout(function () { self.ptr.on = false; }, wait); }
    function mouse(type, fn) { host.addEventListener(type, function (e) { if (e.pointerType !== 'touch') fn(e); }, passive); }
    if (!this.still) {
      mouse('pointermove', function (e) { at(e, false); });
      mouse('pointerdown', function (e) { at(e, true); });
      mouse('pointerleave', function () { release(0); });
      host.addEventListener('touchstart', function (e) { at(e.touches[0], true); }, passive);
      host.addEventListener('touchmove', function (e) { at(e.touches[0], false); }, passive);
      ['touchend', 'touchcancel'].forEach(function (n) { host.addEventListener(n, function () { release(LINGER); }, passive); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; if (self.visible) self.start(); else self.stop(); }).observe(host);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) self.stop(); else self.start(); });
    var rz;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { self.fit(); }, 180); });
    window.addEventListener('ep-theme', function () { if (self.scene.theme) self.scene.theme(); if (self.still) self.drawStill(); });
  };
  P.tap = function (x, y) {
    this.ripples.push({ x: x, y: y, t: this.clock });
    for (var i = 0; i < 26; i++) {
      var a = i / 26 * TAU + Math.random() * 0.2, v = 170 + Math.random() * 230;
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1, c: i % 2 });
    }
    if (this.scene.press) this.scene.press(x, y);
  };
  P.feel = function (dt) {
    var s = this.ptr;
    s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 12 : 2.5));
    s.gx += (s.x - s.gx) * Math.min(1, dt * 14); s.gy += (s.y - s.gy) * Math.min(1, dt * 14);
  };

  /* ----- helpers for scenes ----- */
  P.near = function (x, y, r) {
    var s = this.ptr;
    return s.k < 0.01 ? 0 : Math.max(0, 1 - Math.hypot(x - s.x, y - s.y) / r) * s.k * Math.min(1, this.react);
  };
  P.warp = function (x, y) {
    var n = this.near(x, y, 170), s = this.ptr;
    return { x: x + (s.x - x) * n * 0.7, y: y + (s.y - y) * n * 0.7, n: n };
  };
  P.pull = function (p, i, force) {
    var s = this.ptr, k = s.k * this.react * (force == null ? 1 : force);
    if (k < 0.01) return;
    var a = i * TAU / 10 + this.clock * 2.4, r = (30 + (i % 2) * 18) * this.z, step = Math.min(0.5, 0.16 * k);
    p.x += (s.x + Math.cos(a) * r - p.x) * step; p.y += (s.y + Math.sin(a) * r - p.y) * step;
  };
  P.rgba = function (colour, alpha) {
    var rgb = this.cache[colour];
    if (!rgb) {
      this.g.fillStyle = '#000'; this.g.fillStyle = colour;
      var v = this.g.fillStyle;                                  /* the browser normalises any CSS colour */
      if (v.charAt(0) === '#') { var n = parseInt(v.slice(1), 16); rgb = (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255); }
      else rgb = v.replace(/^rgba?\(/, '').split(',').slice(0, 3).join(',');
      this.cache[colour] = rgb;
    }
    return 'rgba(' + rgb + ',' + Math.max(0, Math.min(1, alpha)) + ')';
  };
  P.halo = function (x, y, r, colour, alpha) {
    var g = this.g, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, this.rgba(colour, alpha)); q.addColorStop(0.45, this.rgba(colour, alpha * 0.4)); q.addColorStop(1, this.rgba(colour, 0));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };

  /* ----- the shared effects, drawn over the scene ----- */
  P.seedMotes = function () {
    var n = Math.max(20, Math.min(46, Math.round(this.W * this.H / 9000)));
    this.motes = [];
    for (var i = 0; i < n; i++) {
      this.motes.push({ x: Math.random() * this.W, y: Math.random() * this.H, vx: 0, vy: 0,
        ph: Math.random() * TAU, v: 22 + Math.random() * 34, r: 1.1 + Math.random() * 1.5, c: i % 2 });
    }
  };
  P.effects = function (dt) {
    var g = this.g, s = this.ptr, col = this.scene.colors(), light = this.scene.light(), self = this;
    var z = this.z, W = this.W, H = this.H, k = s.k * Math.min(1.5, this.react), now = this.clock;
    g.save();
    g.lineCap = 'round';
    if (!light) g.globalCompositeOperation = 'lighter';
    if (k > 0.01) this.halo(s.gx, s.gy, 120 * z, col[0], 0.62 * Math.min(1, k));
    /* the trail of a drag */
    this.trail = this.trail.filter(function (p) { return now - p.t < 0.5; });
    for (var i = 1; i < this.trail.length; i++) {
      var a = this.trail[i - 1], b = this.trail[i], f = 1 - (now - b.t) / 0.5;
      g.strokeStyle = this.rgba(col[0], 0.75 * f); g.lineWidth = (2 + 12 * f) * z;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    /* sparks: always drifting; when the finger is down they rush in and swirl round it */
    this.motes.forEach(function (m, i) {
      var wx = Math.cos(now * 0.7 * self.speed + m.ph) * m.v, wy = Math.sin(now * 0.9 * self.speed + m.ph * 1.7) * m.v;
      var ax = (wx - m.vx) * 2, ay = (wy - m.vy) * 2;
      if (k > 0.01) {
        var ang = m.ph + now * (2.2 + (i % 3) * 0.6), rad = (20 + (i % 6) * 11) * z;
        ax += ((s.x + Math.cos(ang) * rad - m.x) * 34 - m.vx * 7) * k;
        ay += ((s.y + Math.sin(ang) * rad - m.y) * 34 - m.vy * 7) * k;
      }
      m.vx += ax * dt; m.vy += ay * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (k < 0.01) { if (m.x < -10) m.x = W + 10; if (m.x > W + 10) m.x = -10; if (m.y < -10) m.y = H + 10; if (m.y > H + 10) m.y = -10; }
      var c = col[m.c], r = m.r * (1 + 0.8 * Math.min(1, k)) * z;
      g.strokeStyle = self.rgba(c, 0.4 + 0.45 * Math.min(1, k)); g.lineWidth = r * 1.3;
      g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * 0.09, m.y - m.vy * 0.09); g.stroke();
      g.fillStyle = self.rgba(c, 0.55 + 0.35 * Math.sin(now * 3 + m.ph) + k); g.beginPath(); g.arc(m.x, m.y, r, 0, TAU); g.fill();
    });
    /* burst */
    for (i = this.sparks.length - 1; i >= 0; i--) {
      var p = this.sparks[i];
      p.a -= dt * 1.5; if (p.a <= 0) { this.sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.12, dt); p.vy *= Math.pow(0.12, dt);
      g.strokeStyle = this.rgba(col[p.c], p.a); g.lineWidth = 3 * z;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06); g.stroke();
    }
    /* ripples: a flash and three bright rings. A dark edge keeps them visible on pale skies, a white core on dark ones. */
    this.ripples = this.ripples.filter(function (r) { return now - r.t < RIPPLE + 0.3; });
    g.globalCompositeOperation = 'source-over';
    this.ripples.forEach(function (r) {
      var age = now - r.t;
      if (age < 0.25) self.halo(r.x, r.y, 70 * z, light ? col[0] : '#ffffff', 0.85 * (1 - age / 0.25));
      for (var n = 0; n < 3; n++) {
        var q = (age - n * 0.13) / RIPPLE;
        if (q < 0 || q > 1) continue;
        var rad = (12 + (1 - Math.pow(1 - q, 2)) * 150) * z, al = Math.pow(1 - q, 0.7), w = (5 - n) * z;
        [['#000000', w + 4, 0.22], [col[0], w + 1, 1], ['#ffffff', w * 0.35, 0.9]].forEach(function (l) {
          g.strokeStyle = self.rgba(l[0], al * l[2]); g.lineWidth = l[1]; g.beginPath(); g.arc(r.x, r.y, rad, 0, TAU); g.stroke();
        });
      }
    });
    /* the bright point under the finger */
    if (k > 0.05) {
      g.fillStyle = this.rgba(light ? col[0] : '#ffffff', 0.95 * Math.min(1, k)); g.beginPath(); g.arc(s.gx, s.gy, 6 * z, 0, TAU); g.fill();
      g.strokeStyle = this.rgba(col[0], 0.9 * Math.min(1, k)); g.lineWidth = 2.5; g.beginPath(); g.arc(s.gx, s.gy, (17 + Math.sin(now * 6) * 3) * z, 0, TAU); g.stroke();
    }
    g.restore();
  };

  return function (host, canvas, scene) { var stage = new Stage(host, canvas, scene); stage.start(); return stage; };
})();
