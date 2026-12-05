// Footer strip: a peacock runs from Kuala Lumpur to San Francisco; Space, click or tap to jump the bugs.
(function () {
  var strip = document.querySelector(".run"), cv = strip && strip.querySelector("canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), hint = strip.querySelector(".run-hint"), count = strip.querySelector(".run-count");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement, L = 2400, G = 156, SPEED = 190, SKY = 0.32;
  var W = 0, H = 0, k = 1, dpr = 1, cache = null, pal, seed = 1;
  var t = 0, last = 0, raf = 0, shown = false, inView = false;
  var py = 0, vy = 0, phase = 0, trip = 0, bugs = [], nextBug = 1.2, cleared = 0, lastInput = -99, used = false;

  var PAL = {
    dark: { eye: "#5EEAD4", dot: "#35B9D7", pin: "#3B82F6", ink: "#E2E8F0", sky: "rgba(145,161,185,.55)", faint: "rgba(145,161,185,.38)", bg: "#0F172A" },
    light: { eye: "#0D9488", dot: "#087B9E", pin: "#1D4ED8", ink: "#0B1220", sky: "rgba(71,85,105,.5)", faint: "rgba(100,116,139,.4)", bg: "#FBFCFD" }
  };
  var rnd = function () { return (seed = seed * 16807 % 2147483647) / 2147483647; };
  var j = function (a) { return (rnd() - 0.5) * a; };

  // wobbly polyline: each segment is split and nudged, drawn `n` times like a pencil going over it
  function line(c, pts, w, n, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round";
    for (var p = 0; p < (n || 1); p++) {
      c.beginPath();
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.max(1, Math.round(d / 14));
        if (!i) c.moveTo(a[0] + j(1), a[1] + j(1));
        for (var q = 1; q <= s; q++) c.lineTo(a[0] + (b[0] - a[0]) * q / s + j(1.3), a[1] + (b[1] - a[1]) * q / s + j(1.3));
      }
      c.stroke();
    }
  }
  function ring(c, x, y, rx, ry, w, col, fill) {
    var a0 = rnd() * 6.3, pts = [];
    for (var i = 0; i <= 18; i++) { var a = a0 + i / 18 * 6.6, r = 1 + j(0.08); pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
    if (fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x + 1, y + 1, rx, ry, 0, 0, 7); c.fill(); }
    if (w) line(c, pts, w, 1, col);
  }

  // ---- skyline, drawn once per theme into a strip L wide ----
  function block(c, x, w, h, col) {
    line(c, [[x, G], [x, G - h], [x + w, G - h], [x + w, G]], 1.3, 2, col);
    for (var y = G - h + 7; y < G - 4; y += 9) if (rnd() < 0.5) line(c, [[x + 3 + rnd() * (w - 8), y], [x + 5 + rnd() * (w - 6), y]], 1, 1, col);
  }
  function petronas(c, x, col) {
    var p = [[-13, 0], [-13, 62], [-11, 62], [-11, 82], [-9, 82], [-9, 96], [-7, 96], [-7, 106], [-4, 106], [0, 116], [4, 106], [7, 106], [7, 96], [9, 96], [9, 82], [11, 82], [11, 62], [13, 62], [13, 0]];
    line(c, p.map(function (v) { return [x + v[0], G - v[1]]; }), 1.4, 2, col);
    line(c, [[x, G - 116], [x, G - 132]], 1.2, 2, col);
    for (var y = 10; y < 100; y += 14) line(c, [[x - 6, G - y], [x + 6, G - y]], 1, 1, col);
  }
  function scene(c) {
    var s = pal.sky, f = pal.faint;
    seed = 7;
    // Kuala Lumpur
    [[60, 22, 26], [86, 18, 40], [110, 26, 22], [150, 20, 48]].forEach(function (b) { block(c, b[0], b[1], b[2], f); });
    petronas(c, 210, s); petronas(c, 252, s);
    line(c, [[223, G - 50], [239, G - 50]], 1.4, 2, s); line(c, [[223, G - 54], [239, G - 54]], 1, 1, s);
    line(c, [[226, G - 50], [231, G - 40], [236, G - 50]], 1, 1, s);
    [[284, 24, 36], [312, 18, 58], [336, 28, 30]].forEach(function (b) { block(c, b[0], b[1], b[2], f); });
    line(c, [[360, G], [380, G - 9], [420, G - 12], [452, G - 4], [470, G]], 1.2, 2, f); // Bukit Nanas
    line(c, [[412, G - 12], [413, G - 78], [415, G - 78], [417, G - 12]], 1.3, 2, s);
    ring(c, 415, G - 84, 12, 6, 1.4, s); line(c, [[404, G - 90], [426, G - 90]], 1.2, 1, s);
    line(c, [[408, G - 90], [411, G - 98], [419, G - 98], [422, G - 90]], 1.2, 1, s);
    line(c, [[415, G - 98], [415, G - 122]], 1.2, 2, s);
    [[478, 20, 28], [502, 24, 44], [530, 18, 20]].forEach(function (b) { block(c, b[0], b[1], b[2], f); });
    // the Pacific, and the flight across it
    for (var x = 600; x < 1240; x += 46 + rnd() * 40) { var y = G - 3 - rnd() * 8; line(c, [[x, y], [x + 5, y - 2], [x + 10, y], [x + 15, y - 2]], 1, 1, f); }
    c.setLineDash([3, 7]); line(c, Array.from({ length: 21 }, function (_, i) { var u = i / 20; return [560 + u * 760, G - 70 - Math.sin(u * Math.PI) * 60]; }), 1, 1, f); c.setLineDash([]);
    // San Francisco
    line(c, [[1280, G], [1330, G - 30], [1380, G - 40], [1430, G - 26], [1470, G - 14], [1520, G - 22], [1560, G - 10], [1600, G]], 1.3, 2, f);
    line(c, [[1366, G - 39], [1376, G - 92], [1386, G - 39]], 1.2, 2, s); // Sutro Tower
    line(c, [[1373, G - 39], [1376, G - 92]], 1, 1, s);
    [74, 84].forEach(function (y) { line(c, [[1364, G - y], [1388, G - y]], 1.2, 1, s); });
    [1420, 1436, 1452, 1506, 1520].forEach(function (x, i) { var y = G - [28, 23, 18, 21, 17][i]; line(c, [[x, y], [x, y - 9], [x + 6, y - 14], [x + 12, y - 9], [x + 12, y]], 1, 1, f); });
    [[1610, 22, 34], [1636, 18, 52]].forEach(function (b) { block(c, b[0], b[1], b[2], f); });
    line(c, [[1660, G], [1676, G - 104], [1692, G]], 1.4, 2, s); // Transamerica
    line(c, [[1668, G - 52], [1664, G - 52], [1666, G - 64]], 1.1, 1, s); line(c, [[1684, G - 52], [1688, G - 52], [1686, G - 64]], 1.1, 1, s);
    line(c, [[1676, G - 104], [1676, G - 120]], 1.2, 2, s);
    block(c, 1702, 22, 40, f);
    var sf = [[-14, 0], [-12.5, 96], [-9, 112], [-4, 120], [0, 122], [4, 120], [9, 112], [12.5, 96], [14, 0]];
    line(c, sf.map(function (v) { return [1750 + v[0], G - v[1]]; }), 1.4, 2, s); // Salesforce Tower
    [-6, 0, 6].forEach(function (d) { line(c, [[1750 + d, G - 98], [1750 + d * 0.8, G - 116]], 1, 1, s); });
    for (var yy = 12; yy < 92; yy += 13) line(c, [[1741, G - yy], [1759, G - yy]], 1, 1, s);
    [[1774, 24, 62], [1802, 20, 30], [1826, 26, 46], [1860, 18, 24]].forEach(function (b) { block(c, b[0], b[1], b[2], f); });
    line(c, [[1890, G], [1950, G - 22], [2030, G - 30], [2110, G - 12], [2170, G]], 1.3, 2, f);
    // captions
    c.fillStyle = f; c.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
    c.fillText("kuala lumpur", 196, G + 30); c.fillText("san francisco", 1690, G + 30);
  }
  function build() {
    pal = PAL[root.dataset.theme === "light" ? "light" : "dark"];
    cache = document.createElement("canvas");
    cache.width = L * dpr * k; cache.height = 200 * dpr * k;
    var c = cache.getContext("2d"); c.scale(dpr * k, dpr * k); scene(c);
  }

  // ---- sprites ----
  var EYES = [[15.02, 57.15], [29.03, 40.31], [50, 34], [70.97, 40.31], [84.98, 57.15]], DOTS = [[29.75, 63.4], [37.86, 53.65], [50, 50], [62.14, 53.65], [70.25, 63.4]];
  function peacock(x, y, run) {
    var c = ctx, sw = Math.sin(phase), air = y > 0.5, b = air ? 0 : Math.abs(Math.cos(phase)) * 1.5;
    c.save(); c.translate(x, G - y - b); c.scale(1.2, 1.2);
    if (trip > 0) c.rotate(-Math.sin(trip * 9) * 0.12);
    // tail: the brand fan, unchanged, swung back behind the body
    c.save(); c.translate(-8, -24); c.rotate(-1.1 + (air ? 0.18 : sw * 0.04)); c.scale(0.68, 0.68); c.translate(-50, -73);
    EYES.forEach(function (e) { ring(c, e[0], e[1], 6.5, 6.5, 4.4, pal.eye); });
    DOTS.forEach(function (d) { c.fillStyle = pal.dot; c.beginPath(); c.arc(d[0], d[1], 4.25, 0, 7); c.fill(); });
    c.fillStyle = pal.pin; c.beginPath(); c.arc(50, 73, 5.1, 0, 7); c.fill();
    c.restore();
    // legs
    var la = air ? 0.5 : sw * 0.6, lb = air ? -0.3 : -sw * 0.6;
    [la, lb].forEach(function (a, i) { var hx = 1 + i * 2, fx = hx + Math.sin(a) * 15, fy = -17 + Math.cos(a) * 17; line(c, [[hx, -18], [hx + Math.sin(a) * 8 + 2, -10], [fx, fy], [fx + 4, fy]], 1.4, 1, pal.ink); });
    // body, neck, head, crest
    ring(c, 0, -26, 13, 9, 1.5, pal.ink, pal.pin);
    line(c, [[8, -31], [11, -40], [12, -47]], 1.6, 1, pal.ink); line(c, [[3, -33], [6, -41], [8, -47]], 1.4, 1, pal.ink);
    ring(c, 11, -50, 4.6, 4.2, 1.5, pal.ink, pal.pin);
    line(c, [[15, -51], [21, -49.5], [15, -48]], 1.3, 1, pal.ink);
    c.fillStyle = pal.ink; c.beginPath(); c.arc(12.5, -51, 0.9, 0, 7); c.fill();
    [[-0.5, 8], [0, 9], [0.5, 8]].forEach(function (v) { var ex = 10 + Math.sin(v[0]) * v[1], ey = -54 - Math.cos(v[0]) * v[1]; line(c, [[10, -54], [ex, ey]], 1, 1, pal.ink); c.fillStyle = pal.eye; c.beginPath(); c.arc(ex, ey, 1.4, 0, 7); c.fill(); });
    c.restore();
  }
  function bug(o) {
    var c = ctx, x = o.x, w = Math.sin(t * 22 + o.x * 0.1) * 1.5;
    c.save(); c.translate(x, G); c.scale(1.2, 1.2);
    if (o.dead) {
      c.globalAlpha = Math.max(0, 1 - o.dead * 1.6);
      ring(c, 0, -2, 9, 2.2, 1.3, pal.ink, pal.bg);
      line(c, [[-4, -12 - o.dead * 20], [-1, -9 - o.dead * 20], [5, -16 - o.dead * 20]], 1.6, 1, pal.eye);
    } else {
      for (var i = -1; i <= 1; i++) line(c, [[i * 4, -5], [i * 5 - 2 + (i ? w : -w), 0]], 1.1, 1, pal.ink);
      ring(c, 0, -7, 7.5, 5, 1.4, pal.ink, pal.bg);
      line(c, [[0, -12], [0, -2.5]], 1, 1, pal.ink);
      ring(c, -8.5, -7, 2.8, 2.6, 1.3, pal.ink, pal.bg);
      line(c, [[-10, -9], [-14, -14]], 1, 1, pal.ink); line(c, [[-9, -9.5], [-11, -15]], 1, 1, pal.ink);
    }
    c.restore();
  }

  // ---- loop ----
  function px() { return Math.min(Math.max(64, W * 0.16), 220); }
  function frame() {
    var c = ctx, sk = (t * SPEED * SKY) % L, gx = t * SPEED;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W * k, H); c.scale(k, k);
    for (var x = -sk; x < W; x += L) c.drawImage(cache, x, 0, L, 200);
    seed = 99; // the sun or moon sits still while the city moves
    var mx = W * 0.86, my = 38;
    if (pal === PAL.dark) { ring(c, mx, my, 9, 9, 1.2, pal.faint); c.fillStyle = pal.bg; c.beginPath(); c.arc(mx + 5, my - 3, 8, 0, 7); c.fill(); }
    else ring(c, mx, my, 9, 9, 1.2, pal.faint);
    seed = 3; line(c, [[0, G], [W, G]], 1.4, 2, pal.sky);
    for (var n = Math.floor(gx / 31); n * 31 - gx < W; n++) { var h = (n * 7919) % 13, tx = n * 31 - gx; if (h < 6) line(c, [[tx, G + 6 + h], [tx + 4 + h, G + 6 + h]], 1, 1, pal.faint); }
    seed = 1 + Math.floor(t * 8) % 5; // gentle line boil, like a flip-book
    bugs.forEach(bug);
    peacock(px(), py);
  }
  function step(dt) {
    t += dt; phase += dt * (py > 0.5 ? 0 : 15); trip = Math.max(0, trip - dt);
    var me = px(), auto = t - lastInput > 6;
    if ((nextBug -= dt) <= 0) { bugs.push({ x: W + 30, dead: 0, done: false }); nextBug = 1.1 + Math.random() * 2.2; }
    bugs.forEach(function (o) {
      if (o.dead) { o.dead += dt; o.x -= SPEED * dt; return; }
      o.x -= (SPEED + 18) * dt;
      var d = o.x - me;
      if (auto && py < 0.5 && d > 34 && d < 52) jump();
      if (Math.abs(d) < 15 && py < 14) {
        if (vy < 0 && py > 2) { o.dead = 0.01; vy = 320; if (!auto) tally(); }
        else if (!o.done && !trip) { trip = 0.45; o.done = true; }
      }
      if (!o.done && d < -16) { o.done = true; if (!auto) tally(); }
    });
    bugs = bugs.filter(function (o) { return o.x > -40 && o.dead < 0.7; });
    if (py > 0 || vy > 0) { vy -= 1750 * dt; py = Math.max(0, py + vy * dt); if (!py) vy = 0; }
  }
  function tally() { cleared++; count.textContent = cleared + (cleared === 1 ? " bug squashed" : " bugs squashed"); count.hidden = false; }
  function jump() { if (py < 0.5) { vy = 560; py = 0.6; } }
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
    if (still && !bugs.length) bugs = [{ x: px() + 120, dead: 0, done: true }];
    ctx.setTransform(1, 0, 0, 1, 0, 0); dpr = d; frame();
  }
  function user(e) {
    if (still) return;
    if (e) e.preventDefault();
    lastInput = t; jump();
    if (!used) { used = true; hint.classList.add("gone"); }
  }

  addEventListener("keydown", function (e) {
    var a = document.activeElement, tag = a && a.tagName;
    var space = e.code === "Space" || e.key === " ", mine = a === cv && (e.key === "Enter" || e.key === "ArrowUp");
    if (!(space || mine) || e.repeat || e.altKey || e.ctrlKey || e.metaKey || still) return;
    if (a !== cv && (!inView || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(tag) || (a && a.isContentEditable))) return;
    user(e);
  });
  cv.addEventListener("pointerdown", function (e) { if (e.button === 0) user(); });
  new IntersectionObserver(function (es) {
    shown = es[0].isIntersecting; inView = es[0].intersectionRatio >= 0.5;
    shown ? play() : stop();
  }, { threshold: [0, 0.5] }).observe(strip);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : play(); });
  new MutationObserver(function () { build(); frame(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("resize", size);
  if (still) { hint.hidden = true; cv.removeAttribute("tabindex"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "A peacock on a road from Kuala Lumpur to San Francisco"); }
  else if (matchMedia("(pointer: coarse)").matches) hint.textContent = "tap to jump";
  size();
})();
