// Footer strip: a peacock runs Pune, Dubai, Singapore, Kuala Lumpur, San Francisco.
// Space or tap sends a tail eye ahead to fix a bug; up jumps, down dives, left/right lean.
(function () {
  var strip = document.querySelector(".run"), cv = strip && strip.querySelector("canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), hint = strip.querySelector(".run-hint"), count = strip.querySelector(".run-count");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FONT = "10px ui-monospace, SFMono-Regular, Menlo, monospace", root = document.documentElement, L = 2200, G = 152, SPEED = 190, SKY = 0.32, LW = 1.25, WOB = 0.7;
  var W = 0, H = 0, k = 1, dpr = 1, cache = null, pal, seed = 1;
  var t = 0, last = 0, raf = 0, shown = false, inView = false;
  var py = 0, vy = 0, phase = 0, bugs = [], nextBug = 1.2, cleared = 0, lastInput = -99, used = false;
  var HIT = 0.55, hit = 0, dist = 0, fx = []; // collision timer, distance run, flying feathers and sparks
  var ags = [], bl = [1, 1, 1, 1, 1], glow = 0, diving = false, auto = true, off = 0, held = {}; // eyes in flight, each tail eye's bloom, lean

  // two tones (scenery, ink) plus the fan colours; solid colours so crossing strokes never darken
  var PAL = {
    dark: { line: "#56647B", ink: "#CBD5E1", eye: "#5EEAD4", dot: "#35B9D7", pin: "#3B82F6" },
    light: { line: "#98A2B1", ink: "#1E293B", eye: "#0D9488", dot: "#087B9E", pin: "#1D4ED8" }
  };
  var rnd = function () { return (seed = seed * 16807 % 2147483647) / 2147483647; };

  // a pen line: a slow, even sideways wobble that dies out at every corner, so corners stay crisp
  function line(c, pts, col, w) {
    var ph = rnd() * 6.3, run = 0;
    c.strokeStyle = col; c.lineWidth = w || LW; c.lineCap = c.lineJoin = "round"; c.beginPath();
    pts.forEach(function (b, i) {
      if (!i) return c.moveTo(b[0], b[1]);
      var a = pts[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, s = Math.ceil(d / 6);
      for (var q = 1; q <= s; q++) {
        var u = q / s, o = Math.sin(ph + (run + u * d) / 7) * WOB * Math.sin(u * Math.PI);
        c.lineTo(a[0] + dx * u - dy / d * o, a[1] + dy * u + dx / d * o);
      }
      run += d;
    });
    c.stroke();
  }
  function ring(c, x, y, rx, ry, col, w) {
    var a0 = rnd() * 6.3, pts = [];
    for (var i = 0; i <= 24; i++) { var a = a0 + i / 24 * 6.5, r = 1 + Math.sin(a * 2 + a0) * 0.04; pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
    var keep = WOB; WOB = 0; line(c, pts, col, w); WOB = keep;
  }
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

  // ---- skyline, drawn once per theme into a strip L wide; shapes are [dx, height] from an x origin ----
  var sc;
  function P(x, pts) { line(sc, pts.map(function (v) { return [x + v[0], G - v[1]]; }), pal.line); }
  function box(x, w, h) { P(x, [[0, 0], [0, h], [w, h], [w, 0]]); }
  function boxes(list) { list.forEach(function (b) { box(b[0], b[1], b[2]); }); }
  function teeth(x, w, h) { var p = [[0, h]]; for (var i = 0; i < w; i += 5) p.push([i, h + 2.5], [i + 2.5, h + 2.5], [i + 2.5, h], [Math.min(w, i + 5), h]); P(x, p); }
  function sym(x, prof) { P(x, prof.map(function (v) { return [-v[0], v[1]]; }).concat(prof.slice().reverse())); }
  function hill(x, w, h) { var p = []; for (var i = 0; i <= 12; i++) p.push([w * i / 12, h * Math.pow(Math.sin(Math.PI * i / 12), 1.5)]); P(x, p); }
  function sea(x, w) { for (var i = 6; i < w - 10; i += 18) { var h = 4; P(x + i, [[0, h], [2.5, h + 1.5], [5, h], [7.5, h + 1.5]]); } }

  function scene(c) {
    sc = c; seed = 7;
    // Pune: Shaniwar Wada's Delhi Gate, Parvati Hill temple
    boxes([[34, 16, 26], [54, 14, 40]]);
    var g = 132;
    P(g, [[-52, 0], [-52, 20], [-26, 20]]); P(g, [[26, 20], [52, 20], [52, 0]]);
    P(g, [[-26, 0], [-26, 34], [-12, 34], [-12, 0]]); P(g, [[12, 0], [12, 34], [26, 34], [26, 0]]);
    teeth(g - 26, 14, 34); teeth(g + 12, 14, 34); P(g, [[-12, 28], [12, 28]]); teeth(g - 12, 24, 28);
    P(g, [[-6, 0], [-6, 13], [0, 21], [6, 13], [6, 0]]);
    hill(212, 116, 20); var v = 270;
    P(v, [[-6, 20], [-6, 26], [6, 26], [6, 20]]);
    P(v, [[-5, 26], [-4, 33], [-1.5, 38], [1.5, 38], [4, 33], [5, 26]]);
    P(v, [[0, 38], [0, 45], [4, 43.5], [0, 42]]);
    boxes([[334, 18, 32]]);
    // dunes
    P(372, [[0, 0], [20, 6], [42, 3], [62, 9], [84, 2], [96, 0]]);
    // Dubai: Burj Khalifa, Burj Al Arab on its island
    boxes([[478, 16, 24], [498, 18, 40]]);
    P(548, [[-11, 0], [-11, 22], [-8, 22], [-8, 46], [-5.5, 46], [-5.5, 66], [-3.5, 66], [-3.5, 82], [-2, 82], [-1, 98], [0, 112], [1, 98], [2, 90], [3.5, 90], [3.5, 74], [5.5, 74], [5.5, 56], [8, 56], [8, 30], [11, 30], [11, 0]]);
    boxes([[566, 18, 46], [588, 14, 28]]);
    var a = 652;
    P(a, [[-22, 0], [-10, 3], [26, 3], [36, 0]]);
    P(a, [[-6, 3], [-6, 78]]); P(a, [[-6, 70], [5, 64], [14, 51], [19, 34], [19, 16], [15, 3]]);
    P(a, [[-6, 60], [3, 55], [9, 43], [11, 24], [9, 3]]); P(a, [[-15, 56], [-6, 56]]);
    sea(a + 36, 20);
    boxes([[710, 16, 34], [730, 20, 22]]);
    sea(768, 100);
    // Singapore: Marina Bay Sands, Supertrees with their skyway
    boxes([[880, 16, 28]]);
    var m = 940;
    [-22, 0, 22].forEach(function (d) { P(m + d, [[-5, 0], [-4, 54], [4, 54], [5, 0]]); });
    P(m, [[-30, 57], [40, 58.5], [34, 54], [-28, 54], [-30, 57]]);
    [[1010, 36], [1032, 46], [1054, 30]].forEach(function (s) { P(s[0], [[-2.5, 0], [-1.2, s[1] - 12], [-8, s[1]], [8, s[1]], [1.2, s[1] - 12], [2.5, 0]]); });
    boxes([[1076, 18, 40], [1098, 14, 24], [1116, 20, 48], [1140, 16, 26]]);
    hill(1172, 120, 12);
    // Kuala Lumpur: Petronas Towers and skybridge, KL Tower on Bukit Nanas
    boxes([[1300, 16, 26], [1320, 20, 40]]);
    var pt = [[9, 0], [9, 44], [8, 44], [8, 58], [6.5, 58], [6.5, 68], [5, 68], [5, 75], [3, 75], [0, 82]];
    var k1 = 1370, k2 = 1406; sym(k1, pt); sym(k2, pt);
    P(k1, [[0, 82], [0, 96]]); P(k2, [[0, 82], [0, 96]]);
    P(k1, [[9, 36], [27, 36]]); P(k1, [[11, 36], [18, 27], [25, 36]]);
    boxes([[1426, 16, 32]]);
    var kt = 1494;
    P(kt, [[-44, 0], [-24, 5], [0, 7], [26, 5], [46, 0]]);
    P(kt, [[-1.6, 7], [-1.2, 58]]); P(kt, [[1.6, 7], [1.2, 58]]);
    ring(c, kt, G - 61.5, 7, 3.5, pal.line);
    P(kt, [[-6, 65], [-3, 70], [3, 70], [6, 65]]); P(kt, [[0, 70], [0, 94]]);
    boxes([[1550, 18, 44], [1572, 14, 26], [1590, 20, 34]]);
    sea(1626, 104);
    // San Francisco: Sutro Tower on its hill, Transamerica Pyramid, Salesforce Tower
    hill(1730, 120, 20); var st = 1790;
    P(st, [[-6, 20], [-2, 62]]); P(st, [[6, 20], [2, 62]]); P(st, [[0, 20], [0, 70]]);
    P(st, [[-9, 66], [-9, 58], [9, 58], [9, 66]]); P(st, [[-6, 46], [6, 46]]);
    boxes([[1858, 16, 30], [1878, 18, 44]]);
    var ta = 1922;
    P(ta, [[-12, 0], [0, 80], [12, 0]]); P(ta, [[0, 80], [0, 92]]);
    P(ta, [[-4.5, 50], [-8, 50], [-6, 60]]); P(ta, [[4.5, 50], [8, 50], [6, 60]]);
    boxes([[1940, 16, 36]]);
    var sf = 1980;
    sym(sf, [[10, 0], [9.5, 80], [7, 90], [3, 95], [0, 96]]); P(sf, [[-9.5, 80], [9.5, 80]]);
    boxes([[1998, 20, 50], [2022, 16, 30], [2042, 18, 22]]);
    hill(2074, 112, 14);
    // captions: one size, one baseline, centred under each city
    c.fillStyle = pal.line; c.font = FONT; c.textAlign = "center";
    [["pune", 180], ["dubai", 600], ["singapore", 1010], ["kuala lumpur", 1440], ["san francisco", 1920]].forEach(function (n) { c.fillText(n[0], n[1], G + 30); });
  }
  function build() {
    pal = PAL[root.dataset.theme === "light" ? "light" : "dark"];
    cache = document.createElement("canvas");
    cache.width = L * dpr * k; cache.height = 200 * dpr * k;
    var c = cache.getContext("2d"); c.scale(dpr * k, dpr * k); scene(c);
  }

  // ---- actors: same pen, ink outline, brand colour only on the fan and crest ----
  var EYES = [[15.02, 57.15], [29.03, 40.31], [50, 34], [70.97, 40.31], [84.98, 57.15]], DOTS = [[29.75, 63.4], [37.86, 53.65], [50, 50], [62.14, 53.65], [70.25, 63.4]];
  function peacock(x, y) {
    var c = ctx, ink = pal.ink, sw = Math.sin(phase), air = y > 0.5, b = air ? 0 : Math.abs(Math.cos(phase)) * 0.8;
    // after a collision: knocked back, tipped over backwards with a wobble, fan flared, a "!" overhead
    var g = glow / 0.3, p = hit ? 1 - hit / HIT : 1, e = Math.sin(Math.PI * p) * (1 - p), fl = hit ? Math.sin(Math.PI * Math.min(1, p * 1.4)) : 0;
    seed = 11; c.save(); c.translate(x - 18 * e, G - y - b); c.scale(0.9, 0.9);
    if (p < 0.75) { var s = Math.min(1, p * 8); line(c, [[17, -38 - 9 * s], [16.2, -38]], ink); dot(c, 15.9, -34.5, 1, ink); }
    c.rotate(-1 * e + 0.08 * Math.sin(p * 20) * (1 - p));
    // tail: the brand fan, raised behind the body
    c.save(); c.translate(-8, -12); c.rotate(-1.15 - 0.3 * fl - 0.25 * g + (air ? 0.15 : sw * 0.03)); c.scale(0.4 * (1 + 0.4 * fl + 0.12 * g), 0.4 * (1 + 0.4 * fl + 0.12 * g)); c.translate(-50, -73);
    EYES.forEach(function (e, i) { var r = 6.5 * (0.4 + 0.6 * bl[i]); c.globalAlpha = bl[i]; ring(c, e[0], e[1], r, r, pal.eye, LW / 0.36); });
    c.globalAlpha = 1;
    DOTS.forEach(function (d) { dot(c, d[0], d[1], 4.25, pal.dot); }); dot(c, 50, 73, 5.1, pal.pin);
    c.restore();
    var la = air ? 0.5 : sw * 0.6, lb = air ? -0.3 : -sw * 0.6;
    [la, lb].forEach(function (a, i) { var hx = i * 2 - 1, fx = hx + Math.sin(a) * 7, fy = Math.min(0, -7 + Math.cos(a) * 7.3); line(c, [[hx, -7], [hx + Math.sin(a) * 3 + 1.2, -3.5], [fx, fy], [fx + 2.5, fy]], ink); });
    ring(c, 0, -11, 7.5, 5, ink);
    line(c, [[4, -15.5], [6, -20], [6.6, -23.5]], ink); line(c, [[7.2, -13.2], [9.6, -19], [10, -23.5]], ink);
    ring(c, 8.4, -26, 2.6, 2.6, ink);
    line(c, [[10.9, -26.7], [13.6, -26], [10.9, -25.2]], ink);
    dot(c, 9.1, -26.4, 0.6, ink);
    [-0.5, 0, 0.5].forEach(function (r) { var ex = 8.2 + Math.sin(r) * 3.6, ey = -28.6 - Math.cos(r) * 3.6; line(c, [[8.2, -28.6], [ex, ey]], ink); dot(c, ex, ey, 0.9, pal.eye); });
    c.restore();
  }
  function bug(o) {
    var c = ctx, ink = pal.ink, w = Math.sin(t * 22 + o.x * 0.1), d = o.dead, u = Math.min(1, d / 0.18), r = Math.min(1, d / 0.26);
    seed = 5; c.save(); c.translate(o.x, G - (o.y || 0) - o.h);
    if (o.fly) { c.translate(0, -4); c.rotate(o.fly * 14); c.translate(0, 4); }
    if (d) {
      // fixed: the outline collapses flat in ~180ms, a 14px teal ripple, "+1" floats up
      c.fillStyle = pal.eye; c.font = FONT; c.textAlign = "center";
      c.globalAlpha = Math.max(0, Math.min(1, (0.7 - d) / 0.3)); c.fillText("+1", 0, -16 - Math.min(1, d / 0.3) * 12);
      if (r < 1) { c.globalAlpha = 1 - r; ring(c, 0, -3, 4 + r * 10, 2 + r * 5, pal.eye); }
      c.globalAlpha = Math.max(0, Math.min(1, (0.55 - d) / 0.25));
      ring(c, 0, -4 + 2.7 * u, 4.5 + 1.5 * u, 3 - 1.7 * u, ink);
      line(c, [[-3, -2 + 1.5 * u], [-4.5 - 3.5 * u, 0]], ink); line(c, [[3, -2 + 1.5 * u], [4.5 + 3.5 * u, 0]], ink);
    } else {
      for (var i = -1; i <= 1; i++) line(c, [[i * 3, -2.5], [i * 3.6 - 1 + (i ? w : -w), 0]], ink);
      ring(c, 0, -4, 4.5, 3, ink); line(c, [[0, -7], [0, -1]], ink);
      ring(c, -5.8, -3.8, 1.5, 1.5, ink);
      line(c, [[-6.6, -5.2], [-9, -8]], ink); line(c, [[-5.8, -5.3], [-7, -8.8]], ink);
      if (o.h) { var f = 2.4 * (0.7 + 0.3 * w); ring(c, -2.2, -8 - f, 1.7, f, ink); ring(c, 2.2, -8 - f, 1.7, f, ink); } // a flier: two outline wings
    }
    c.restore();
  }
  // an eye in flight: one teal ring with a short fading wake
  function eye(a) {
    var c = ctx, y = G - a.h + Math.sin(t * 9 + a.s) * 2, g = c.createLinearGradient(a.x - 20, 0, a.x - 4, 0);
    g.addColorStop(0, pal.eye + "00"); g.addColorStop(1, pal.eye + "88");
    seed = 13; c.globalAlpha = a.f ? Math.max(0, 1 - a.f / 0.2) : 1;
    line(c, [[a.x - 20, y], [a.x - 4, y]], g); ring(c, a.x, y, 2.8, 2.8, pal.eye); c.globalAlpha = 1;
  }

  // ---- loop ----
  function px() { var b = Math.min(Math.max(72, W * 0.16), 200); return b + off * (off > 0 ? W * 0.36 - b : b - W * 0.12); } // lean: 12%-36% of the width
  function frame() {
    var c = ctx, sk = (dist * SKY) % L, gx = dist;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W * k, H);
    c.scale(k, k);
    for (var x = -sk; x < W; x += L) c.drawImage(cache, x, 0, L, 200);
    seed = 99; var mx = W * 0.9, my = 26; // the sun or moon sits still while the city moves
    if (pal === PAL.dark) { c.strokeStyle = pal.line; c.lineWidth = LW; c.beginPath(); c.arc(mx, my, 7, 0.9, 5.4); c.arc(mx + 4, my - 2.2, 5.6, 4.6, 1.5, true); c.closePath(); c.stroke(); }
    else ring(c, mx, my, 7, 7, pal.line);
    seed = 3; line(c, [[0, G], [W, G]], pal.line);
    for (var n = Math.floor(gx / 26); n * 26 - gx < W; n++) { var h = (n * 2654435761 >>> 7) % 13, tx = n * 26 - gx; if (h < 3) line(c, [[tx, G + 6 + h], [tx + 5 + h, G + 6 + h]], pal.line); }
    bugs.forEach(bug);
    ags.forEach(eye);
    peacock(px(), py);
    fx.forEach(function (f) { c.globalAlpha = f.l / f.L; line(c, [[f.x, f.y], [f.x - f.vx * 0.05, f.y - f.vy * 0.05]], pal[f.c]); });
    c.globalAlpha = 1;
  }
  function burst(x, y, n, a0, a1, cols, life, sp) {
    for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * (i + Math.random() * 0.6) / n, s = (110 + Math.random() * 90) * (sp || 1); fx.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: life, L: life, c: cols[i % cols.length] }); }
  }
  function step(dt) {
    t += dt; phase += dt * (py > 0.5 ? 0 : 17); hit = Math.max(0, hit - dt); glow = Math.max(0, glow - dt);
    var lean = (held.r ? 1 : 0) - (held.l ? 1 : 0); off += (lean - off) * Math.min(1, dt * (lean ? 5 : 12));
    var me = px(), p = 1 - hit / HIT, v = SPEED * (1 + off * (off > 0 ? 0.3 : 0.4)) * (hit ? 0.3 + 0.7 * p * p : 1);
    auto = !used || t - lastInput > 8; dist += v * dt;
    bl = bl.map(function (b) { return Math.min(1, b + dt / 1.1); });
    if ((nextBug -= dt) <= 0) { bugs.push({ x: W + 30, dead: 0, done: false, h: Math.random() < 0.25 ? 32 : 0, ai: Math.random() < 0.6 }); nextBug = 1.1 + Math.random() * 2.2; }
    ags = ags.filter(function (a) { a.x += 440 * dt; if (a.f) a.f += dt; else if (a.x - a.s > 170) a.f = 0.01; return a.f < 0.2; });
    bugs.forEach(function (o) {
      if (o.fly) { o.fly += dt; o.x += 260 * dt; o.y += o.vy * dt; o.vy -= 1100 * dt; return; }
      if (o.dead) { if ((o.stop -= dt) < 0) { o.dead += dt; o.x -= v * dt; } return; } // ~35ms hitstop
      o.x -= (v + 18) * dt;
      var d = o.x - me, rel = py - o.h;
      ags.forEach(function (a) { if (!o.dead && !a.f && Math.abs(o.x - a.x) < 9 && Math.abs(a.h - o.h - 4) < 12) { fix(o); a.f = 0.2; } });
      if (o.dead) return;
      if (auto && o.h) { if (o.ai && py < 0.5 && d > 100 && d < 130) jump(); if (py > 20 && d < 150 && !o.sent) o.sent = dispatch(); }
      else if (auto) { if (o.ai && d > 70 && d < 110 && !o.sent) o.sent = dispatch(); if (py < 0.5 && d > 26 && d < 42) jump(); }
      if (Math.abs(d) < 9 && vy < 0 && rel < 16 && rel > -2 && (rel > 1 || diving)) { fix(o); vy = 340; diving = false; bl[bl.indexOf(Math.min.apply(0, bl))] = 1; }
      else if (Math.abs(d) < 9 && rel < 8 && rel > -24 && !o.done && !hit) {
        hit = HIT; o.done = true; o.fly = 0.01; o.y = 0; o.vy = 640;
        if (py < 0.5) { vy = 170; py = 0.6; }
        burst(me - 8, G - py - 16, 6, -2.9, -0.5, ["eye", "dot", "ink"], 0.5);
      }
      if (d < -12) o.done = true;
    });
    bugs = bugs.filter(function (o) { return o.fly ? o.fly < 1.2 : o.x > -40 && o.dead < 0.7; });
    fx = fx.filter(function (f) { f.l -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 420 * dt; return f.l > 0; });
    if (py > 0 || vy > 0) { vy -= 1750 * dt; py = Math.max(0, py + vy * dt); if (!py) vy = 0, diving = false; }
  }
  function fix(o) { o.dead = 0.01; o.stop = 0.035; burst(o.x, G - o.h - 5, 4, -2.8, -0.35, ["ink"], 0.22, 0.45); if (!auto) tally(); }
  function tally() { cleared++; count.textContent = cleared + (cleared === 1 ? " bug fixed" : " bugs fixed"); count.hidden = false; hint.hidden = true;
    if (count.animate) count.animate([{ transform: "scale(1.2)", transformOrigin: "0 50%", color: "var(--teal)" }, { transform: "none", transformOrigin: "0 50%" }], { duration: 300, easing: "ease-out" }); }
  function jump() { if (py < 0.5) { vy = 440; py = 0.6; } }
  function dive() { if (py > 2) { vy = Math.min(vy, -900); diving = true; } }
  // send the first full eye, middle out; it re-blooms in ~1.1s, so the tail shows what is left
  function dispatch() { var i = [2, 1, 3, 0, 4].find(function (j) { return bl[j] >= 1; }); if (i == null) return; bl[i] = 0; glow = 0.3; ags.push({ x: px() - 2, s: px() - 2, h: py + 8, f: 0 }); return 1; }
  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    step(dt); frame(); raf = requestAnimationFrame(loop);
  }
  function play() { if (!raf && !still && shown && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  function size() {
    var r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3), nk = r.height / 200;
    W = r.width / nk; H = r.height;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    if (d !== dpr || nk !== k || !cache) { dpr = d; k = nk; build(); }
    if (still && !bugs.length) bugs = [{ x: px() + 90, dead: 0, done: true, h: 0 }];
    ctx.setTransform(1, 0, 0, 1, 0, 0); dpr = d; frame();
  }
  function user(e, act) {
    if (still) return;
    if (e) e.preventDefault();
    used = true; lastInput = t; auto = false; act();
    hint.classList.add("gone");
  }

  // keys only while the strip is half on screen and focus is not in a control
  var MOVE = { arrowleft: "l", a: "l", arrowright: "r", d: "r" };
  addEventListener("keydown", function (e) {
    var a = document.activeElement, tag = a && a.tagName, key = e.key.toLowerCase(), m = MOVE[key];
    var act = key === " " || (a === cv && key === "enter") ? dispatch : key === "arrowup" || key === "w" ? jump : key === "arrowdown" || key === "s" ? dive : m && function () { held[m] = 1; };
    if (!act || e.altKey || e.ctrlKey || e.metaKey || still) return;
    if (a !== cv && (!inView || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(tag) || (a && a.isContentEditable))) return;
    if (e.repeat) return m && e.preventDefault();
    user(e, act);
  });
  addEventListener("keyup", function (e) { var m = MOVE[e.key.toLowerCase()]; if (m) held[m] = 0; });
  addEventListener("blur", function () { held = {}; });
  cv.addEventListener("pointerdown", function (e) { if (e.pointerType !== "touch" && e.button === 0) user(0, dispatch); });
  // touch: tap sends, swipe up jumps, swipe down dives mid-air (on the ground it scrolls)
  var ty = 0, sw = 0;
  cv.addEventListener("touchstart", function (e) { ty = e.touches[0].clientY; sw = 0; }, { passive: true });
  cv.addEventListener("touchmove", function (e) {
    var dy = e.touches[0].clientY - ty;
    if (!sw && Math.abs(dy) > 4) sw = dy < 0 ? (user(0, jump), 1) : py > 2 ? (user(0, dive), 1) : 2;
    if (sw === 1 && e.cancelable) e.preventDefault();
  }, { passive: false });
  cv.addEventListener("touchend", function () { if (!sw) user(0, dispatch); });
  new IntersectionObserver(function (es) {
    shown = es[0].isIntersecting; inView = es[0].intersectionRatio >= 0.5;
    shown ? play() : stop();
  }, { threshold: [0, 0.5] }).observe(strip);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : play(); });
  new MutationObserver(function () { build(); frame(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("resize", size);
  if (still) { hint.hidden = true; cv.removeAttribute("tabindex"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "A peacock on a road from Pune through Dubai, Singapore and Kuala Lumpur to San Francisco"); }
  else if (matchMedia("(pointer: coarse)").matches) hint.textContent = "tap to dispatch · swipe ↑ jump";
  size();
})();
