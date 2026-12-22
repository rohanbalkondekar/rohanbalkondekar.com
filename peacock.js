// Writing footer: a peacock dances by the sea, set in monospace glyphs on a fixed grid.
// The fan opens when the band scrolls into view; the pointer pushes glyphs and ripples the water; a tap shakes the train.
(function () {
  var cv = document.querySelector(".wf-sea");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CH = " .,:;-~_'|/\\<>^o0O@*%#&8", G = {}, NG = 9, N = 11, RP = 70, EX = 1.18;
  for (var g = 0; g < CH.length; g++) G[CH[g]] = g;
  var BIRD = ["     o o o", "      \\|/", "      ##", "     ##e#>", "      ###", "     ###", "    ###", "    ###", "    ####", "   ######", "  ########", "  #########", "  #########", "  #########", "   #######", "    #####"];
  var GRAD = { light: ["#0D9488", "#087B9E", "#1D4ED8"], dark: ["#5EEAD4", "#35B9D7", "#3B82F6"] };
  var W, H, C, A, cols, rows, dpr, atlas, hz, bx, by, R, rock, right;
  var ch, co, al, pr, ox, oy, vx, vy;
  var t = 0, last = 0, raf = 0, inView = false, born = still ? -9 : -1, tap = -9, px = -1e4, py = -1e4, rip = [], lastRip = 0;

  var hs = function (i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
  function grad(f, s) { var k = f < .5 ? 0 : 1, u = f * 2 - k, a = hex(s[k]), b = hex(s[k + 1]); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * u); }) + ")"; }

  // glyph atlas: row 0 is ink, rows 1..NG step through the brand gradient
  function build() {
    var dark = root.dataset.theme !== "light", s = GRAD[dark ? "dark" : "light"];
    var ink = getComputedStyle(root).getPropertyValue("--ink").trim() || (dark ? "#e4ddcd" : "#2b2722");
    A = Math.round(C * dpr);
    atlas = document.createElement("canvas"); atlas.width = CH.length * A; atlas.height = (NG + 1) * A;
    var a = atlas.getContext("2d");
    a.font = Math.round(A * 1.08) + "px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"; a.textAlign = "center"; a.textBaseline = "middle";
    for (var r = 0; r <= NG; r++) { a.fillStyle = r ? grad((r - 1) / (NG - 1), s) : ink; for (var i = 1; i < CH.length; i++) a.fillText(CH[i], i * A + A / 2, r * A + A * .54); }
  }

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    if (!W || !H) return;
    C = W < 640 ? 7 : 10; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cols = Math.ceil(W / C); rows = Math.ceil(H / C);
    var n = cols * rows; ch = new Uint8Array(n); co = new Uint8Array(n); pr = new Uint8Array(n); al = new Float32Array(n);
    ox = new Float32Array(n); oy = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
    hz = Math.round(rows * .66); R = (W < 640 ? 15 : 16) * C;
    var b0 = R * EX + 4 * C; right = cv.dataset.side === "right";
    bx = right ? W - b0 : b0; // tucked into a corner: left by default, data-side="right" for the right
    // a low stippled shore from the bird's edge, highest under the bird, sinking into the sea past it
    rock = [];
    for (var i = 0; i < cols; i++) { var xe = right ? W - i * C : i * C, d = (xe - b0) / (xe < b0 ? b0 + 6 * C : 9 * C); rock[i] = d < 1 ? 4.2 * (1 - d * d) + Math.sin(i * .7) * .3 : 0; }
    by = (rows - Math.round(rock[bx / C | 0])) * C - 7 * C;
    build(); frame();
  }

  function put(x, y, c, k, a, p) {
    var i = Math.floor(x / C), j = Math.floor(y / C);
    if (i < 0 || j < 0 || i >= cols || j >= rows) return;
    var q = j * cols + i;
    if (p < pr[q]) return;
    pr[q] = p; ch[q] = G[c]; co[q] = k; al[q] = a;
  }
  var slant = function (dx, dy) { var a = (Math.atan2(-dy, dx) * 57.3 + 360) % 180; return a < 22 || a > 158 ? "-" : a < 68 ? "/" : a < 112 ? "|" : "\\"; };
  function seg(x0, y0, x1, y1, k, a, p, c) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) / (C * .7)), s = c || slant(dx, dy);
    for (var q = 0; q <= n; q++) if (c || q % 2 === 0) put(x0 + dx * q / n, y0 + dy * q / n, s, k, a, p);
  }
  function blob(cx, cy, rx, ry, fn) {
    for (var j = Math.floor((cy - ry) / C); j <= (cy + ry) / C; j++) for (var i = Math.floor((cx - rx) / C); i <= (cx + rx) / C; i++) {
      var x = (i + .5) * C, y = (j + .5) * C, d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 1) fn(x, y, d, i, j);
    }
  }
  // an ocellus: a bright centre glyph, a ring of o, a faint halo of dots
  function eye(x, y, s, k, a, c) {
    blob(x, y, 2.7 * s * C, 2.7 * s * C, function (X, Y, d) {
      d *= 2.7 * s;
      if (d < .75 * s + .1) put(X, Y, c, k, a, 7); else if (d < 1.75 * s) put(X, Y, s < 1 ? "." : "o", k, a * .85, 6); else put(X, Y, ".", k, a * .4, 5);
    });
  }

  function sea() {
    var deep = rows - hz;
    for (var j = hz; j < rows; j++) {
      var p = (j - hz) / deep, ph = hs(j, 7) * 40, sp = (.18 + hs(j, 3) * .3) * (j % 2 ? 1 : -1);
      for (var i = 0; i < cols; i++) {
        var x = (i + .5) * C, y = (j + .5) * C, w = 0;
        for (var r = 0; r < rip.length; r++) {
          var o = rip[r], age = t - o.t, e = Math.abs(Math.hypot(x - o.x, (y - o.y) * 2.4) - age * 110);
          if (e < 18) w += (1 - e / 18) * (1 - age / 2.2) * 1.4;
        }
        var n = Math.sin(i * .34 * (1 - p * .4) + ph + t * sp) * .5 + Math.sin(i * .061 - t * sp * .5 + ph * 2) * .5;
        if (j === hz) { if (hs(i, j) > .2) put(x, y, "-", 0, .3 + w * .5, 1); }
        else if (w > .3) put(x, y, w > .7 ? "~" : "-", 0, Math.min(1, .3 + w * .5), 1);
        else if (n > .74 - p * .18) put(x, y, n > .9 - p * .1 ? "~" : "-", 0, .14 + p * .2, 1);
        else if (hs(i, j) > .987) put(x, y, ".", 0, .2 + .2 * Math.sin(t * 2 + i), 1);
      }
    }
    // a distant town on the horizon, on the side away from the bird
    var town = "1213121142121", tx = right ? Math.floor(cols * .06) : Math.floor(Math.min(cols * .84, cols - town.length - 3));
    for (i = 0; i < town.length; i++) for (var h = 0; h < +town[i]; h++) put((tx + i + .5) * C, (hz - 1 - h + .5) * C, h === +town[i] - 1 ? (town[i] > 3 ? "^" : "'") : "|", 0, .3, 1);
  }

  function shore() {
    for (var i = 0; i < cols; i++) for (var j = Math.floor(rows - rock[i]); j < rows; j++) {
      var d = (j + 1 - rows + rock[i]) / Math.max(1, rock[i]), v = hs(i, j + 9);
      if (v < .12 + d * .6) put((i + .5) * C, (j + .5) * C, v < d * .25 ? ":" : ".", 0, .25 + d * .4 + v * .2, 2);
    }
  }

  function scene() {
    pr.fill(0); ch.fill(0);
    var u = born === -1 ? 0 : Math.max(0, Math.min(1, (t - born) / .9)), e = u < 1 ? 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2) : 1;
    var dt = born === -1 ? -1 : t - born - .95, sway = dt > 0 && dt < 1.6 ? Math.sin(dt * 7.85) * Math.sin(dt / 1.6 * Math.PI) : 0;
    var rt = t - tap, rat = rt < 1.2 ? Math.pow(1 - rt / 1.2, 2) : 0, wave = rt / .9 * (N + 6) - 3, br = Math.sin(t * 1.1) * .012;
    sea(); shore();
    var X = bx + sway * .9 * C, P = function (lx, ly) { return [X + lx * C, by + ly * C - Math.abs(sway) * .4 * C]; };
    // the train: N feathers that swing up from trailing on the shore to a raised fan
    var pv = P(.2, -1.4), ang = [], rad = [];
    for (var i = 0; i < N; i++) {
      var f = i / (N - 1), open = 90 + (192 - 204 * f - 90) * (1 + br) + sway * 4;
      ang[i] = (194 + (f - .5) * 4) * (1 - e) + open * e + Math.sin(t * 48 + i * 1.3) * rat * 2.5;
      rad[i] = R * (1.05 - .05 * e) * (1 + br * .5);
    }
    // sparse dots between the spokes give the fan its body
    var lo = Math.min(ang[0], ang[N - 1]), hi = Math.max(ang[0], ang[N - 1]);
    blob(pv[0], pv[1], R * EX, R, function (x, y, d, i, j) {
      var a = Math.atan2((pv[1] - y) * EX, x - pv[0]) * 57.3; if (a < -90) a += 360;
      if (a < lo - 2 || a > hi + 2) return;
      put(x, y, " ", 0, 0, 3);
      if (d < .3 || hs(i, j) < .8) return;
      var f = (192 - a) / 204, kw = rat * Math.exp(-Math.pow(f * (N - 1) - wave, 2) / 4);
      put(x, y, d > .7 ? "'" : ".", 1 + Math.round(Math.max(0, Math.min(1, f)) * (NG - 1)), .2 + kw * .6, 3);
    });
    for (i = 0; i < N; i++) {
      var a = ang[i] / 57.3, cx = Math.cos(a) * EX, cy = -Math.sin(a), k = 1 + Math.round(i / (N - 1) * (NG - 1));
      var kw = rat * Math.exp(-Math.pow(i - wave, 2) / 3), r = rad[i];
      seg(pv[0] + cx * R * .32, pv[1] + cy * R * .32, pv[0] + cx * (r - 2 * C), pv[1] + cy * (r - 2 * C), k, .3 + kw * .5, 4);
      eye(pv[0] + cx * r, pv[1] + cy * r, 1 + kw * .25, k, Math.min(1, .9 + kw), kw > .15 ? "*0O@"[Math.min(3, kw * 4 | 0)] : "@");
      if (i < N - 1) { var b = (ang[i] + ang[i + 1]) / 114.6, m = (i + .5) / (N - 1); eye(pv[0] + Math.cos(b) * EX * r * .7, pv[1] - Math.sin(b) * r * .7, .6, 1 + Math.round(m * (NG - 1)), .8 + kw * .2, "o"); }
      if (i % 2 && i < N - 1) eye(pv[0] + cx * r * .44, pv[1] + cy * r * .44, .42, k, .7 + kw * .3, "o");
    }
    // the bird in ink, from a glyph map: crest, head in profile, S neck, heavy body; a one-cell gap cuts it out of the fan
    for (var r = 0; r < BIRD.length; r++) for (var c = 0; c < BIRD[r].length; c++) {
      var g = BIRD[r][c], o = P(c - 6.5, r - 11);
      if (g === " ") continue;
      if (g !== "o") for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) put(o[0] + dx * C, o[1] + dy * C, " ", 0, 0, 8);
      put(o[0], o[1], g === "e" ? "o" : g === "#" ? "##@8"[hs(r, c) * 4 | 0] : g, 0, g === "#" ? .92 : .8, 9);
    }
    for (var s = -1; s <= 1; s += 2) {
      var lift = Math.max(0, sway * s) * .9, l0 = P(s * 1.2, 5), l1 = [l0[0] + s * .3 * C, by + 7 * C - lift * C];
      seg(l0[0], l0[1], l1[0], l1[1], 0, .85, 9, "|"); put(l1[0] + C, l1[1], "_", 0, .85, 9);
    }
  }

  function frame() {
    if (!ch) return;
    var on = px > -1e3, rr = RP * RP;
    for (var j = 0, q = 0; j < rows; j++) for (var i = 0; i < cols; i++, q++) {
      if (on && !still) {
        var dx = (i + .5) * C - px, dy = (j + .5) * C - py, d2 = dx * dx + dy * dy;
        if (d2 < rr && d2 > 1) { var d = Math.sqrt(d2), f = Math.pow(1 - d / RP, 2) * 1.6; vx[q] += dx / d * f; vy[q] += dy / d * f; }
      }
      vx[q] = (vx[q] - ox[q] * .1) * .84; vy[q] = (vy[q] - oy[q] * .1) * .84; ox[q] += vx[q]; oy[q] += vy[q];
    }
    while (rip.length && t - rip[0].t > 2.2) rip.shift();
    scene();
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (q = 0; q < ch.length; q++) {
      if (!ch[q]) continue;
      var x = (q % cols) * C + ox[q], y = (q / cols | 0) * C + oy[q], a = al[q];
      if (on) { dx = x + C / 2 - px; dy = y + C / 2 - py; d2 = dx * dx + dy * dy; if (d2 < rr) a = Math.min(1, a + (1 - Math.sqrt(d2) / RP) * .45); }
      ctx.globalAlpha = a; ctx.drawImage(atlas, ch[q] * A, co[q] * A, A, A, Math.round(x * dpr), Math.round(y * dpr), A, A);
    }
  }

  function loop(now) {
    raf = 0; t += Math.min(.05, (now - last) / 1000); last = now; frame(); wake();
  }
  function wake() { if (!raf && inView && !still && !document.hidden) { if (!last || performance.now() - last > 100) last = performance.now(); raf = requestAnimationFrame(loop); } }

  var hit = function () { return Math.hypot(px - bx, py - by) < R * 1.05 && py < by + 7 * C; };
  cv.addEventListener("pointermove", function (ev) {
    var r = cv.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top;
    cv.style.cursor = hit() ? "pointer" : "";
    if (py > hz * C && t - lastRip > .12) { rip.push({ x: px, y: py, t: t }); lastRip = t; if (rip.length > 8) rip.shift(); }
  });
  cv.addEventListener("pointerleave", function () { px = py = -1e4; });
  cv.addEventListener("pointerdown", function (ev) {
    var r = cv.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top;
    if (hit() && t - tap > .4) { tap = t; if (still) { tap = -9; } }
    if (ev.pointerType !== "mouse") setTimeout(function () { px = py = -1e4; }, 700);
  });
  new IntersectionObserver(function (es) {
    inView = es[0].isIntersecting;
    if (inView && born === -1) born = t + .05;
    wake();
  }, { threshold: .35 }).observe(cv);
  new MutationObserver(function () { if (ch) { build(); frame(); } }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", wake);
  addEventListener("resize", function () { if (cv.clientWidth !== W) size(); });
  size();
})();
