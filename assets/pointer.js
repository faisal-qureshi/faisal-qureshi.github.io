/* One shared "where is the visitor pointing" helper for every animated canvas (home hero, photo header, page banners).
   Mouse and pen use pointer events. Fingers use touch events, because the browser cancels pointer events as soon as the page starts to scroll.
   All listeners are passive and nothing is prevented, so scrolling and pinch-zoom work as before.
   EPPointer(host, canvas, {point(x, y, pressed), lift(), release()})
     point   = the finger or mouse is at x,y (canvas coordinates in CSS pixels); pressed = just touched or clicked
     lift    = a mouse button came up (the mouse is still there)
     release = the mouse left, or a finger has been gone for a moment (so a tap is still seen) */
window.EPPointer = function (host, canvas, on) {
  'use strict';
  var LINGER = 1600, timer;
  function at(p, pressed) { clearTimeout(timer); var b = canvas.getBoundingClientRect(); on.point(p.clientX - b.left, p.clientY - b.top, pressed); }
  function release(wait) { clearTimeout(timer); timer = setTimeout(on.release, wait); }
  function mouse(type, fn) { host.addEventListener(type, function (e) { if (e.pointerType !== 'touch') fn(e); }, { passive: true }); }
  mouse('pointermove', function (e) { at(e, false); });
  mouse('pointerdown', function (e) { at(e, true); });
  mouse('pointerup', function () { if (on.lift) on.lift(); });
  mouse('pointerleave', function () { release(0); });
  host.addEventListener('touchstart', function (e) { at(e.touches[0], true); }, { passive: true });
  host.addEventListener('touchmove', function (e) { at(e.touches[0], false); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (n) { host.addEventListener(n, function () { release(LINGER); }, { passive: true }); });
};
