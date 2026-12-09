/* The one shared base for every animated canvas (home hero, photo header, page banners). It owns:
   sizing, the frame loop (paused off-screen and on a hidden tab), reduced motion, mouse and touch,
   and the effects the visitor sees. Under a moving pointer these are quiet on purpose: fine motes of dust that
   catch the light and drift a little toward it, and a soft pool of light that follows with a delay.
   A click or tap draws every moving particle gracefully into that spot and lets it go again.
   A scene only draws itself.

   EPStage(host, canvas, scene) with scene = {
     resize(stage)      the size changed: set up again (stage.W, stage.H, stage.dpr)
     draw(t, dt, stage) draw one frame (the context transform is already set to CSS pixels)
     colors()           [accent, second]: the effect colours
     light()            true when the background is light
     spot(x, y, stage)  optional: where a click or tap there should gather ({x, y}), when something covers the canvas
     theme()            optional: the light/dark button was used }

   Helpers for scenes: stage.pull(point, i, force) lets a point lean toward the finger, stage.near(x, y, r) says
   how close the finger is (0..1), stage.rgba(colour, alpha).
   EVERY MOVING PARTICLE is drawn where one of these says, so that a click or tap reaches it:
     stage.gathered(x, y, particle)     -> {x, y, n}: where to draw it now (n = 0..1, how far it is drawn in)
     stage.gathered(x, y, null, i)      the same for one of the ten (i = 0..9): they meet as a ring of ten
     stage.warp(x, y, particle)         for a background dot: also bends it toward a hovering pointer
   They change only where a thing is drawn, never where it is, so everything flows back onto its own path.
   Settings (banner.yaml): motion_speed, reaction, reaction_strength, max_fps.
   All listeners are passive and nothing is prevented, so scrolling and pinch-zoom work as before. */
window.EPStage = (function () {
  'use strict';
  var TAU = Math.PI * 2, LINGER = 900;
  var CONTROLS = 'a,button,input,select,textarea,label,summary,audio,video';   /* a click on these is theirs, not ours */
  /* the gathering: seconds to arrive, to the start of leaving, to be back; and its size in CSS pixels */
  var DRAW_IN = 0.95, HOLD = 1.5, LET_GO = 2.1, STAGGER = 0.3, MOST = 4, SPOT = 46, RING = 26, SWIRL = 1.15;
  var TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return { a: i * TAU / 10, r: RING, d: i * 0.018, spin: 0.9 }; });

  function ease(a) { a = a < 0 ? 0 : a > 1 ? 1 : a; return a * a * a * (a * (a * 6 - 15) + 10); }

  /* one click or tap */
  function Gather(x, y, born) { this.x = x; this.y = y; this.born = born; this.release = born + HOLD; }
  Gather.prototype.share = function (now, delay) {                 /* 0 = free, 1 = at the spot */
    return ease((now - this.born - delay) / DRAW_IN) * (1 - ease((now - this.release - delay) / LET_GO));
  };
  Gather.prototype.over = function (now) { return now > this.release + STAGGER + LET_GO; };
  Gather.prototype.move = function (at, slot, now, z) {            /* a spiral in to its own place round the spot */
    var k = this.share(now, slot.d);
    if (k <= 0) return;
    var a = SWIRL * Math.sin(Math.PI * k), c = Math.cos(a), s = Math.sin(a), dx = at.x - this.x, dy = at.y - this.y,
      turn = slot.a + (now - this.born) * slot.spin, r = slot.r * z;
    at.x = this.x + (dx * c - dy * s) * (1 - k) + Math.cos(turn) * r * k;
    at.y = this.y + (dx * s + dy * c) * (1 - k) + Math.sin(turn) * r * k;
    at.n = Math.max(at.n, k);
  };

  function Stage(host, canvas, scene) {
    var cf = window.EP_B || {};
    this.host = host; this.canvas = canvas; this.scene = scene; this.g = canvas.getContext('2d');
    this.still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.speed = cf.motion_speed == null ? 1 : cf.motion_speed;
    this.react = cf.reaction === false ? 0 : (cf.reaction_strength == null ? 1 : cf.reaction_strength);
    this.frameMs = 1000 / (cf.max_fps || 30);
    this.ptr = { x: 0, y: 0, on: false, k: 0, gx: 0, gy: 0 };   /* k: how strongly the finger is felt, eased 0..1 */
    this.W = this.H = 0; this.t = 0; this.clock = 0; this.last = 0; this.running = false; this.visible = true;
    this.motes = []; this.gathers = []; this.cache = {};
    this.listen();
    this.fit();
  }

  var P = Stage.prototype;

  /* ----- size and loop ----- */
  P.fit = function () {
    var b = this.canvas.getBoundingClientRect(), W = Math.round(b.width), H = Math.round(b.height);
    if (!W || !H || (W === this.W && H === this.H)) return;      /* a phone's moving address bar must not restart the scene */
    this.W = W; this.H = H; this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.z = Math.max(1, Math.min(1.35, W / 800));              /* effects grow a little with a wide canvas */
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
    function spot(p) { var b = self.canvas.getBoundingClientRect(); return { x: p.clientX - b.left, y: p.clientY - b.top }; }
    function at(p) {
      if (!self.react) return;
      clearTimeout(timer);
      var s = self.ptr, q = spot(p);
      if (!s.on) { s.gx = q.x; s.gy = q.y; }
      s.x = q.x; s.y = q.y; s.on = true;
    }
    function release(wait) { clearTimeout(timer); timer = setTimeout(function () { self.ptr.on = false; }, wait); }
    function mouse(type, fn) { host.addEventListener(type, function (e) { if (e.pointerType !== 'touch') fn(e); }, passive); }
    if (!this.still) {
      mouse('pointermove', at);
      mouse('pointerdown', at);
      mouse('pointerleave', function () { release(0); });
      host.addEventListener('touchstart', function (e) { at(e.touches[0]); }, passive);
      host.addEventListener('touchmove', function (e) { at(e.touches[0]); }, passive);
      ['touchend', 'touchcancel'].forEach(function (n) { host.addEventListener(n, function () { release(LINGER); }, passive); });
      /* "click" is a click or a real tap: a finger that scrolls the page never sends it */
      host.addEventListener('click', function (e) {
        if (!self.react || (e.target.closest && e.target.closest(CONTROLS)) || String(window.getSelection())) return;
        var q = spot(e);
        self.tap(q.x, q.y);
      }, passive);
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
    var now = this.clock, to = this.scene.spot ? this.scene.spot(x, y, this) : { x: x, y: y };
    if (this.gathers.length >= MOST) return;
    this.gathers.forEach(function (g) { g.release = Math.min(g.release, now); });   /* the earlier spot lets go */
    this.gathers.push(new Gather(to.x, to.y, now));
  };
  P.feel = function (dt) {                                       /* everything arrives and leaves slowly */
    var s = this.ptr;
    s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 2.2 : 1.4));
    s.gx += (s.x - s.gx) * Math.min(1, dt * 4); s.gy += (s.y - s.gy) * Math.min(1, dt * 4);
  };

  /* ----- helpers for scenes ----- */
  P.near = function (x, y, r) {
    var s = this.ptr;
    return s.k < 0.01 ? 0 : Math.max(0, 1 - Math.hypot(x - s.gx, y - s.gy) / r) * s.k * Math.min(1, this.react);
  };
  P.gathered = function (x, y, particle, ten) {
    var at = { x: x, y: y, n: 0 }, now = this.clock, z = this.z;
    if (!this.gathers.length) return at;
    var slot = ten != null ? TEN[ten % 10] : particle.slot || (particle.slot = {
      a: Math.random() * TAU, r: 4 + Math.sqrt(Math.random()) * SPOT, d: Math.random() * STAGGER, spin: 0.3 + Math.random() * 0.9 });
    this.gathers.forEach(function (g) { g.move(at, slot, now, z); });
    return at;
  };
  P.warp = function (x, y, particle) {
    var n = this.near(x, y, 150), s = this.ptr;
    var at = this.gathered(x + (s.gx - x) * n * 0.18, y + (s.gy - y) * n * 0.18, particle);
    at.n = Math.max(n * 0.45, at.n * 0.35);                      /* how much brighter to draw it */
    return at;
  };
  P.pull = function (p, i, force) {
    var s = this.ptr, k = s.k * this.react * (force == null ? 1 : force);
    if (k < 0.01) return;
    var a = i * TAU / 10 + this.clock * 0.25, r = (60 + (i % 3) * 16) * this.z, step = Math.min(0.2, 0.025 * k);
    p.x += (s.gx + Math.cos(a) * r - p.x) * step; p.y += (s.gy + Math.sin(a) * r - p.y) * step;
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
    var n = Math.max(14, Math.min(34, Math.round(this.W * this.H / 13000)));
    this.motes = [];
    for (var i = 0; i < n; i++) {
      this.motes.push({ x: Math.random() * this.W, y: Math.random() * this.H, vx: 0, vy: 0,
        ph: Math.random() * TAU, v: 5 + Math.random() * 10, r: 0.6 + Math.random() * 1.1, c: i % 2 });
    }
  };
  P.effects = function (dt) {
    var g = this.g, s = this.ptr, col = this.scene.colors(), light = this.scene.light(), self = this;
    var z = this.z, W = this.W, H = this.H, k = s.k * Math.min(1, this.react), now = this.clock;
    g.save();
    if (!light) g.globalCompositeOperation = 'lighter';
    if (k > 0.01) this.halo(s.gx, s.gy, 170 * z, col[0], 0.13 * k);
    this.motes.forEach(function (m) {
      var wx = Math.cos(now * 0.22 * self.speed + m.ph) * m.v, wy = Math.sin(now * 0.3 * self.speed + m.ph * 1.7) * m.v;
      var n = self.near(m.x, m.y, 190 * z);
      m.vx += ((wx - m.vx) * 1.2 + (s.gx - m.x) * 0.35 * n) * dt;
      m.vy += ((wy - m.vy) * 1.2 + (s.gy - m.y) * 0.35 * n) * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < -10) m.x = W + 10; if (m.x > W + 10) m.x = -10; if (m.y < -10) m.y = H + 10; if (m.y > H + 10) m.y = -10;
      var q = self.gathered(m.x, m.y, m), lit = Math.max(n, q.n);
      var c = col[m.c], alpha = 0.24 + 0.14 * Math.sin(now * 1.1 + m.ph) + 0.55 * lit, r = m.r * (1 + 0.6 * lit) * z;
      /* on its way it leaves a hair of light behind (not across the canvas when it wraps round an edge) */
      if (q.n > 0.01 && m.last && Math.hypot(q.x - m.last.x, q.y - m.last.y) < 80) {
        g.strokeStyle = self.rgba(c, 0.5 * q.n); g.lineWidth = r * 1.1; g.lineCap = 'round';
        g.beginPath(); g.moveTo(m.last.x, m.last.y); g.lineTo(q.x, q.y); g.stroke();
      }
      m.last = q;
      if (lit > 0.05) self.halo(q.x, q.y, r * 5, c, 0.22 * lit);
      g.fillStyle = self.rgba(c, alpha); g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.fill();
    });
    /* a breath of light at the spot while everything is there */
    this.gathers = this.gathers.filter(function (a) { return !a.over(now); });
    this.gathers.forEach(function (a) {
      var k = a.share(now, STAGGER / 2);
      if (k > 0.005) self.halo(a.x, a.y, (38 + 40 * k) * z, col[0], 0.24 * k);
    });
    g.restore();
  };

  return function (host, canvas, scene) { var stage = new Stage(host, canvas, scene); stage.start(); return stage; };
})();
