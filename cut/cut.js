/* C-101 fold drawings: folds each tray up in bend order, then lets it lie flat again.
   No library, no network. With prefers-reduced-motion (or no script) the markup's folded end state stays. */
(function () {
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var C30 = Math.cos(Math.PI / 6), Q = Math.PI / 2, LOOP = 9;
  var STARTS = [0.6, 1.6, 2.6, 3.6, 4.6];

  function ease(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }

  function angles(t) {
    if (t >= 8) { var u = Q * (1 - ease(t - 8)); return [u, u, u, u, u]; }
    return STARTS.map(function (s) { return Q * ease(t - s); });
  }

  function geom(W, D, H, R, a) {
    var c1 = Math.cos(a[0]), s1 = Math.sin(a[0]), c2 = Math.cos(a[1]), s2 = Math.sin(a[1]),
        c3 = Math.cos(a[2]), s3 = Math.sin(a[2]), c4 = Math.cos(a[3]), s4 = Math.sin(a[3]),
        cr = Math.cos(a[3] - a[4]), sr = Math.sin(a[3] - a[4]);
    var t0 = [0, D + H * c4, H * s4], t1 = [W, D + H * c4, H * s4];
    return {
      faces: [
        [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]],
        [[0, 0, 0], [W, 0, 0], [W, -H * c1, H * s1], [0, -H * c1, H * s1]],
        [[0, 0, 0], [0, D, 0], [-H * c2, D, H * s2], [-H * c2, 0, H * s2]],
        [[W, 0, 0], [W, D, 0], [W + H * c3, D, H * s3], [W + H * c3, 0, H * s3]],
        [[0, D, 0], [W, D, 0], t1, t0],
        [t0, t1, [W, t1[1] + R * cr, t1[2] + R * sr], [0, t0[1] + R * cr, t0[2] + R * sr]]
      ],
      lines: [[[0, 0, 0], [W, 0, 0]], [[0, 0, 0], [0, D, 0]], [[W, 0, 0], [W, D, 0]], [[0, D, 0], [W, D, 0]], [t0, t1]]
    };
  }

  function make(g) {
    var v = g.getAttribute('data-fold').split(' ').map(Number);
    var W = v[0], D = v[1], H = v[2], R = v[3], s = v[4], ox = v[5], oy = v[6];
    var faces = [], lines = [], i;
    for (i = 0; i < 6; i++) faces.push(g.querySelector('.f' + i));
    for (i = 0; i < 5; i++) lines.push(g.querySelector('.l' + i));
    var seams = g.querySelectorAll('.sm');
    var svg = g.ownerSVGElement, tag = svg && svg.querySelector('.ok-tag');
    function pt(p) {
      return (ox + (p[0] - p[1]) * C30 * s).toFixed(2) + ',' + (oy + (p[0] + p[1]) * 0.5 * s - p[2] * s).toFixed(2);
    }
    function draw(t) {
      var G = geom(W, D, H, R, angles(t)), k;
      for (k = 0; k < 6; k++) faces[k].setAttribute('points', G.faces[k].map(pt).join(' '));
      for (k = 0; k < 5; k++) lines[k].setAttribute('points', G.lines[k].map(pt).join(' '));
      var on = t >= 5.6 && t < 8 ? '1' : '0';
      for (k = 0; k < seams.length; k++) seams[k].style.opacity = on;
      if (tag) tag.style.opacity = on;
    }
    function rest() {
      draw(6);
      for (var k = 0; k < seams.length; k++) seams[k].style.opacity = '';
      if (tag) tag.style.opacity = '';
    }
    return { el: svg || g, draw: draw, rest: rest, t0: null, live: false };
  }

  var items = Array.prototype.map.call(document.querySelectorAll('g[data-fold]'), make);
  if (!items.length) return;
  var raf = 0;

  function reduced() { return !mq || mq.matches; }

  function frame(now) {
    raf = 0;
    if (reduced()) return;
    var any = false;
    items.forEach(function (it) {
      if (!it.live) return;
      any = true;
      if (it.t0 === null) it.t0 = now;
      it.draw(((now - it.t0) / 1000) % LOOP);
    });
    if (any) raf = window.requestAnimationFrame(frame);
  }

  function kick() { if (!raf && !reduced()) raf = window.requestAnimationFrame(frame); }

  function settle() {
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    items.forEach(function (it) { it.t0 = null; it.rest(); });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        items.forEach(function (it) {
          if (it.el === e.target) { it.live = e.isIntersecting; if (!it.live) { it.t0 = null; it.rest(); } }
        });
      });
      kick();
    });
    items.forEach(function (it) { io.observe(it.el); });
  } else {
    items.forEach(function (it) { it.live = true; });
    kick();
  }

  if (mq) {
    var onChange = function () { if (reduced()) settle(); else kick(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }
})();
