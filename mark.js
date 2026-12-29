// The logo is a small toy: eleven rubber balls resting in the shape of the peacock fan. One simulation drives everything.
// The pointer knocks each one it crosses, once, or pulls one out alone. They bounce, flatten where they hit, and fall back to
// their own places. A click sends a wave out from the nearest ball, which lifts every other one straight away from it.
// However a ball left its place, the same pull brings it home.
// The image is the logo; this canvas covers the page only while a ball moves. Lengths are in the SVG's units, y points down.
(function () {
  var img = document.querySelector(".side .mark"), plume = document.querySelector(".plume");
  if (!img || !plume) return;
  var STEP = 1 / 4800, GRAVITY = 1100, BOUNCE = .86, SEAT = 3.5, REACH = 28; // SEAT: how far a knock must move a resting ball to free it. REACH: the furthest a knock can send one
  var calm = matchMedia("(prefers-reduced-motion: no-preference) and (forced-colors: none)");
  var link = img.parentNode, cv, pen, balls, walls, raf = 0, last, left;
  var WAVE = 900, waves = []; // how fast a wave spreads
  var held = null, press = null, brush = null, seen = null, dragged = false;

  // the same eleven circles as img/mark.svg
  function build() {
    var ball = function (r, tint, wide) { return function (c) {
      // out: seconds since it left its seat, or -1 while seated. dent: how flat it is along (nx, ny)
      return { x: c[0], y: c[1], vx: 0, vy: 0, home: c, r: r, mass: r * r / 78, tint: tint, line: wide, out: -1, knocked: false, thrown: false, met: false, glide: null, dip: 0, dent: 0, rate: 0, nx: 1, ny: 0 };
    }; };
    balls = [[15.02, 57.15], [29.03, 40.31], [50, 34], [70.97, 40.31], [84.98, 57.15]].map(ball(8.85, "--t", 4.7))
      .concat([[29.75, 63.4], [37.86, 53.65], [50, 50], [62.14, 53.65], [70.25, 63.4]].map(ball(4.25, "--c")), [[50, 73]].map(ball(5.1, "--b")));
    if (cv) return;
    cv = document.createElement("canvas"); pen = cv.getContext("2d");
    cv.setAttribute("aria-hidden", "true");
    link.appendChild(cv);
  }

  // The canvas covers the window but lives in the link, so it scrolls with the logo. The browser rounds the image to whole
  // screen pixels; this does the same sums, so the two swap unseen.
  function fit() {
    var box = img.getBoundingClientRect(), home = link.getBoundingClientRect(), k = devicePixelRatio, scale = box.height / 56 * k;
    var w = Math.floor(document.documentElement.clientWidth * k), h = Math.floor(innerHeight * k), x = Math.round(box.left * k), y = Math.round(box.top * k);
    var midX = (x + Math.round(box.right * k)) / 2, midY = y + Math.round(box.height * k) / 2;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    cv.style.cssText = "width:" + w / k + "px;height:" + h / k + "px;translate:" + (box.left - home.left - x / k) + "px " + (box.top - home.top - y / k) + "px";
    pen.setTransform(scale, 0, 0, scale, midX - 50 * scale, midY - 52 * scale);
    walls = [50 - midX / scale, 52 - midY / scale, 50 + (w - midX) / scale, 52 + (h - midY) / scale];
  }
  function place(e) {
    var box = img.getBoundingClientRect(), k = 56 / box.height;
    return { x: 50 + (e.clientX - box.left - box.width / 2) * k, y: 52 + (e.clientY - box.top - box.height / 2) * k };
  }

  function adrift(b) { return Math.hypot(b.x - b.home[0], b.y - b.home[1]); }
  function lively(b) { return b === held || b.out >= 0 && b.out < 1.2; }
  function mass(b) { return b.mass * (b === held ? 5 : 1); } // a held one has a hand behind it
  // flatten to this much, unless it is flatter already
  function flatten(b, nx, ny, dent) { dent = Math.min(.2, dent); if (dent > b.dent) { b.dent = dent; b.rate = 0; b.nx = nx; b.ny = ny; } }
  // bounce off something that does not move: a window edge, or the floor of its own seat
  function rebound(b, nx, ny, keep) {
    var v = b.vx * nx + b.vy * ny;
    b.vx -= nx * v * (1 + keep); b.vy -= ny * v * (1 + keep);
    flatten(b, nx, ny, Math.min(.18, Math.abs(v) / 5000));
  }

  function tick() {
    waves = waves.filter(function (w) {
      w.r += WAVE * STEP;
      balls.forEach(function (b) {
        var x = b.home[0] - w.x, y = b.home[1] - w.y, d = Math.hypot(x, y);
        if (b === held || d >= w.r || w.past.includes(b)) return;
        w.past.push(b);
        if (d < 1) { b.dip = .3; if (b.out >= 0) glide(b, 0, 0, 0); return; } // the one under the pointer is pressed in
        glide(b, x / d, y / d, w.force / (1 + d / 220), true);
        flatten(b, x / d, y / d, .1);
      });
      return w.past.length < 11 && w.r < 260;
    });
    balls.forEach(function (b) {
      var hx = b.home[0] - b.x, hy = b.home[1] - b.y, far = Math.hypot(hx, hy) || 1e-6, speed = Math.hypot(b.vx, b.vy), ax, ay, drag;
      b.dip -= b.dip * 11 * STEP;
      b.rate -= (b.dent * 1300 + b.rate * 50) * STEP; b.dent += b.rate * STEP; // rubber takes about a tenth of a second to fill out again
      // Crossing a seat knocks its ball, wherever the ball is, so the same stroke always gives the same knocks
      var px = brush ? b.home[0] - brush.x : 99, py = brush ? b.home[1] - brush.y : 99, gap = Math.hypot(px, py) || 1e-6, met = gap < b.r + (b.met ? 8 : 6), fresh = met && !b.met;
      b.met = met;
      if (b.glide) return descend(b);
      if (fresh && b !== held) knock(b, px / gap, py / gap);
      if (b === held) { // carried on a short stiff spring
        ax = (Math.max(walls[0] + b.r, Math.min(walls[2] - b.r, press.x)) - b.x) * 8000;
        ay = (Math.max(walls[1] + b.r, Math.min(walls[3] - b.r, press.y)) - b.y) * 8000; drag = 150;
      } else if (b.out < 0) { // seated: pushed aside it comes straight back
        ax = hx * 400; ay = hy * 400; drag = 34;
        if (far < 1) b.knocked = false;
        if (b.knocked && far > SEAT) b.out = 0;
      } else { // loose: falls towards its seat through the air, and hops there until it is slow enough to stay
        b.out += STEP;
        ax = hx / far * GRAVITY; ay = hy / far * GRAVITY; drag = .35 + speed / 4200;
        var fall = (b.vx * hx + b.vy * hy) / far, side = (b.vy * hx - b.vx * hy) / far, steer = side * Math.min(8, 200 / far);
        ax += hy / far * steer; ay -= hx / far * steer;
        if (b.thrown && far < 2.5 && fall > 0) { b.thrown = false; waves.push({ x: b.home[0], y: b.home[1], r: 0, force: Math.min(130, speed / 4), past: balls.filter(function (o) { return o === b || o.out >= 0 || o.glide; }) }); } // the one you threw lands with a splash
        if (far < 2.5 && fall > 0) { if (speed < 130) { b.out = -1; b.knocked = false; } else rebound(b, hx / far, hy / far, .34); }
        if (b.out >= 1) return glide(b, 0, 0, 0); // long enough: straight home, past whatever is in the way
        else {
          if (b.x < walls[0] + b.r && b.vx < 0 || b.x > walls[2] - b.r && b.vx > 0) rebound(b, 1, 0, BOUNCE);
          if (b.y < walls[1] + b.r && b.vy < 0 || b.y > walls[3] - b.r && b.vy > 0) rebound(b, 0, 1, BOUNCE);
        }
      }
      b.vx += (ax - b.vx * drag) * STEP; b.vy += (ay - b.vy * drag) * STEP;
      var top = Math.min(1, (b === held ? 5000 : 2400) / (Math.hypot(b.vx, b.vy) || 1));
      b.vx *= top; b.vy *= top;
      if (b !== held && !b.thrown) { // never faster outwards than would carry it to REACH
        var out = -(b.vx * hx + b.vy * hy) / far, most = Math.sqrt(2 * GRAVITY * Math.max(0, REACH - far));
        if (out > most) { b.vx += hx / far * (out - most); b.vy += hy / far * (out - most); }
      }
    });
    for (var i = 0; i < 11; i++) for (var j = 0; j < i; j++) touch(balls[i], balls[j]);
    balls.forEach(function (b) { b.x += b.vx * STEP; b.y += b.vy * STEP; });
  }

  // away from the pointer and along its stroke. A slow stroke still shows, and a quick one is only about twice as strong
  function knock(b, x, y) {
    var pace = Math.hypot(brush.vx, brush.vy) || 1e-6;
    x += brush.vx / pace; y += brush.vy / pace;
    var n = Math.hypot(x, y) || 1, speed = 130 + 170 * pace / (pace + 900);
    b.vx = x / n * speed; b.vy = y / n * speed; b.out = 0; b.knocked = true; b.thrown = false;
  }

  // Two balls press into each other and push back, harder the deeper. They return less than they took, which is the bounce.
  function touch(a, b) {
    var nx = b.x - a.x, ny = b.y - a.y, far = Math.hypot(nx, ny) || 1e-6, reach = a.r + b.r, deep = reach - far;
    if (deep <= 0 || a.glide || b.glide) return;
    nx /= far; ny /= far;
    var ma = mass(a), mb = mass(b), hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, rub = (a.vy - b.vy) * nx - (a.vx - b.vx) * ny, part = deep / reach;
    var push = 22500 * deep * (1 + 700 * part * part) * (hit > 0 ? 1 : BOUNCE * BOUNCE) * STEP * ma * mb / (ma + mb), slip = Math.max(-.08, Math.min(.08, rub / 200)) * push;
    a.vx -= (nx * push - ny * slip) / ma; a.vy -= (ny * push + nx * slip) / ma;
    b.vx += (nx * push - ny * slip) / mb; b.vy += (ny * push + nx * slip) / mb;
    if (lively(a) || lively(b)) a.knocked = b.knocked = true;
    flatten(a, nx, ny, part); flatten(b, nx, ny, part);
  }

  // Gliding: a ball lifted by a wave rises along (x, y), and one that is astray also has that way to come. Both fall under
  // the same pull and hop once or twice on landing. Nothing is hit on the way, so a wave stays as even as the logo.
  function glide(b, x, y, speed, gather) {
    var ox = b.x - b.home[0], oy = b.y - b.home[1], far = Math.hypot(ox, oy) || 1e-6;
    b.glide = { x: x, y: y, lift: { at: 0, v: speed }, ox: ox / far, oy: oy / far, back: { at: far, v: gather ? -Math.min(300, far * 14) : (b.vx * ox + b.vy * oy) / far } };
    b.out = -1; b.knocked = b.thrown = false; b.vx = b.vy = 0;
  }
  function descend(b) {
    var g = b.glide;
    [g.lift, g.back].forEach(function (m) {
      if (!m.at && !m.v) return;
      m.v -= GRAVITY * STEP; m.at += m.v * STEP;
      if (m.at <= 0) { m.at = 0; m.v = m.v < -60 ? -m.v * .34 : 0; }
    });
    b.x = b.home[0] + g.x * g.lift.at + g.ox * g.back.at;
    b.y = b.home[1] + g.y * g.lift.at + g.oy * g.back.at;
    if (!g.lift.at && !g.lift.v && !g.back.at && !g.back.v) b.glide = null;
  }

  function paint() {
    var css = getComputedStyle(plume);
    pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, cv.width, cv.height); pen.restore();
    balls.forEach(function (b) {
      // flat along the hit and wider across it, so the area stays; a ring keeps an even stroke
      var line = (b.line || 0) * (1 - b.dip), r = b.r * (1 - b.dip) - line / 2, flat = r - b.dent * b.r;
      pen.beginPath(); pen.ellipse(b.x, b.y, flat, r * r / flat, Math.atan2(b.ny, b.nx), 0, Math.PI * 2);
      pen.fillStyle = pen.strokeStyle = "rgb(" + css.getPropertyValue(b.tint).trim().split(/\s+/) + ")";
      if (line) { pen.lineWidth = line; pen.stroke(); } else pen.fill();
    });
  }

  function stop() {
    cancelAnimationFrame(raf); raf = 0; held = brush = null; waves = [];
    link.classList.remove("live", "held");
    cv.width = cv.height = 0;
  }
  function frame(now) {
    var dt = Math.max(1 / 100, Math.min((now - last) / 1000, 1 / 30)), to = held ? press : seen, from = held || brush, n;
    last = now;
    fit();
    if (held) { to = place(press); from = { x: press.x, y: press.y }; to.x += press.dx; to.y += press.dy; }
    n = Math.floor((left += dt) / STEP); left -= n * STEP;
    if (brush) { if (!to || !near(brush, to)) brush = null; else { brush.vx = (to.x - brush.x) / dt; brush.vy = (to.y - brush.y) / dt; } }
    for (var i = 1; i <= n; i++) { // the pointer moves a little on every step, not once a frame
      if (held) { press.x = from.x + (to.x - from.x) * i / n; press.y = from.y + (to.y - from.y) * i / n; }
      if (brush) { brush.x += brush.vx * dt / n; brush.y += brush.vy * dt / n; }
      tick();
    }
    var rest = !held && balls.every(function (b) { return b.out < 0 && !b.glide && b.dip < .01 && adrift(b) < .04 && Math.hypot(b.vx, b.vy) < 1 && Math.abs(b.dent) < .003; });
    if (rest && !waves.length && !(brush && Math.hypot(brush.vx, brush.vy) > 1)) return stop();
    paint();
    link.classList.add("live");
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf) return;
    build();
    last = performance.now() - 16; left = 0;
    raf = requestAnimationFrame(frame);
  }

  function splash(p) {
    dragged = true; // the logo links to this very page, so do not reload it under the wave
    start();
    var seat = balls.reduce(function (a, b) { return Math.hypot(b.home[0] - p.x, b.home[1] - p.y) < Math.hypot(a.home[0] - p.x, a.home[1] - p.y) ? b : a; }).home;
    balls.forEach(function (b) { if (adrift(b) > .5) glide(b, 0, 0, 0, true); }); // loose ones hurry home first, so the wave stays even
    waves = [{ x: seat[0], y: seat[1], r: 0, force: 175, past: [] }];
  }

  function near(a, b) { return Math.max(a.x, b.x) > -9 && Math.min(a.x, b.x) < 109 && Math.max(a.y, b.y) > 10 && Math.min(a.y, b.y) < 94; }
  function drop() {
    press = null;
    if (!held) return;
    if (adrift(held) < 28) { var b = held; held = null; glide(b, 0, 0, 0); } // the hand only slipped
    else { held.out = 0; held.thrown = true; held = null; }
    link.classList.remove("held");
  }

  addEventListener("pointerdown", function (e) {
    if (press) return;
    dragged = false;
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || !calm.matches) return;
    // touch can only take a ball from the logo, where the page is not listening for a scroll
    if (!link.contains(e.target) && (!raf || e.pointerType === "touch")) return;
    if (!raf) build();
    // the balls are tiny, so the nearest one within a finger's reach will do
    var p = place(e), reach = e.pointerType === "touch" ? 50 : 32;
    balls.forEach(function (b) { var d = Math.hypot(b.x - p.x, b.y - p.y) - b.r; if (d < reach) { reach = d; press = { ball: balls.indexOf(b) }; } });
    if (!press) return;
    brush = null;
    press.id = e.pointerId; press.slack = e.pointerType === "touch" ? 8 : 4;
    press.clientX = press.downX = e.clientX; press.clientY = press.downY = e.clientY;
    if (e.pointerType !== "touch") splash(p); // a finger may be starting a scroll, so it splashes when it lifts
  }, true);
  addEventListener("pointermove", function (e) {
    var was = seen;
    if (!press) {
      if (e.pointerType === "touch") return;
      seen = place(e);
      if (brush || !was || !calm.matches || !near(was, seen)) return;
      brush = { x: was.x, y: was.y, vx: 0, vy: 0 };
      return start();
    }
    if (e.pointerId !== press.id) return;
    if (!held && Math.hypot(e.clientX - press.downX, e.clientY - press.downY) > press.slack) {
      start();
      held = balls[press.ball]; held.glide = null; dragged = true;
      var p = place({ clientX: press.downX, clientY: press.downY });
      if (held.out < 0) { p.x += held.x - held.home[0]; p.y += held.y - held.home[1]; } // the wave may have moved it since the press
      press.dx = held.x - p.x; press.dy = held.y - p.y; press.x = held.x; press.y = held.y;
      link.classList.add("held");
      try { link.setPointerCapture(press.id); } catch (e) {}
    }
    press.clientX = e.clientX; press.clientY = e.clientY;
  }, { passive: true });
  ["pointerup", "pointercancel"].forEach(function (k) { addEventListener(k, function (e) { if (press && e.pointerId === press.id) { if (k === "pointerup" && !held && e.pointerType === "touch") splash(place(e)); drop(); seen = null; } }); });
  addEventListener("blur", drop);
  // while a ball is held the page must not select text, nor follow the link afterwards. A swipe down still scrolls (touch-action)
  ["mousedown", "contextmenu"].forEach(function (k) { addEventListener(k, function (e) { if (press) e.preventDefault(); }); });
  link.addEventListener("dragstart", function (e) { e.preventDefault(); }); // no ghost of the logo from dragging the name
  addEventListener("click", function (e) { if (e.detail && (dragged || raf && link.contains(e.target))) { e.preventDefault(); e.stopPropagation(); } dragged = false; }, true);
  document.addEventListener("pointerleave", function () { seen = null; });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { drop(); if (raf) stop(); } });
  calm.addEventListener("change", function () { drop(); if (raf) stop(); });
})();
