// Headline fluid: a pointer or finger stirs the colour inside "run companies." like liquid, and a click drops a pebble in it.
// A small stable-fluids solver bends the same gradient the CSS draws, so with nothing stirred the two are identical
// and can swap unseen. The words stay real text; this canvas sits behind them and shows only while the colour moves.
// Lengths are in em and y points down. Without WebGL 2, and for reduced motion, the CSS gradient carries on alone.
(function () {
  var plume = document.querySelector(".plume");
  if (!plume) return;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (seen) {
    if (plume.classList.toggle("away", !seen.pop().isIntersecting)) stop();
  }).observe(plume);
  if (!window.WebGL2RenderingContext || !plume.getAnimations || !document.fonts) return;

  var PAD = .7, CELL = 1 / 20, SETTLE = 6, SINK = .06; // room around the word, grid cell, seconds from the last stir back to calm, seconds a drop takes to sink in
  var calm = matchMedia("(prefers-reduced-motion: no-preference) and (forced-colors: none)");
  var cv = document.createElement("canvas"), gl, prog, vel, prs, dye, sea, drops = [], mask, silk, tint;
  var em, dpr, wide, high, box, at, from, slow = 0, raf = 0, last = 0, idle = 0, path = 0;
  cv.setAttribute("aria-hidden", "true");

  var HEAD = "#version 300 es\nprecision highp float; precision highp sampler2D; in vec2 uv; out vec4 o; uniform vec2 size, cell; uniform float dt; uniform sampler2D V, P, D, S;\n" +
    // how much of a brush stroke from a to b covers this point, and the place across it (-1 to 1)
    "uniform vec4 seg; uniform vec2 push; float side; float brush(vec2 x, float r) { vec2 l = seg.zw - seg.xy, q = x - seg.xy; float n = dot(l, l);" +
    " if (n < 1e-7) return 0.; q -= l * clamp(dot(q, l) / n, 0., 1.); side = clamp((l.x * q.y - l.y * q.x) / sqrt(n) / r, -1., 1.); return exp(-dot(q, q) / r / r); }\n";
  var SHADERS = {
    // carry the flow along itself, keep its curls tight, and drag it with the pointer
    flow: "void main() { vec2 x = uv * size, e = cell / size; vec3 c = texture(V, uv).xyz; vec2 v = texture(V, uv - c.xy * dt / size).xy;" +
      "vec2 n = vec2(abs(texture(V, uv + vec2(e.x, 0)).z) - abs(texture(V, uv - vec2(e.x, 0)).z), abs(texture(V, uv + vec2(0, e.y)).z) - abs(texture(V, uv - vec2(0, e.y)).z));" +
      "v += 7. * cell.y * dt * c.z * vec2(n.y, -n.x) / (length(n) + 1e-3);" +
      "v = mix(v, push, brush(x, .3) * .6) * exp(-.55 * dt); vec2 w = smoothstep(vec2(0), vec2(.25), min(x, size - x)); o = vec4(v * w.x * w.y, 0, 1); }",
    split: "void main() { vec2 e = cell / size; o = vec4(texture(P, uv).x * .8, (texture(V, uv + vec2(e.x, 0)).x - texture(V, uv - vec2(e.x, 0)).x + texture(V, uv + vec2(0, e.y)).y - texture(V, uv - vec2(0, e.y)).y) * .5 * cell.x, 0, 1); }",
    press: "void main() { vec2 e = cell / size; o = vec4((texture(P, uv + vec2(e.x, 0)).x + texture(P, uv - vec2(e.x, 0)).x + texture(P, uv + vec2(0, e.y)).x + texture(P, uv - vec2(0, e.y)).x - texture(P, uv).y) * .25, texture(P, uv).y, 0, 1); }",
    // take out the pressure so the flow turns instead of bunching up; z keeps the spin
    turn: "void main() { vec2 e = cell / size; vec2 X = vec2(e.x, 0), Y = vec2(0, e.y); vec2 v = texture(V, uv).xy - .5 / cell.x * vec2(texture(P, uv + X).x - texture(P, uv - X).x, texture(P, uv + Y).x - texture(P, uv - Y).x);" +
      "o = vec4(v, (texture(V, uv + X).y - texture(V, uv - X).y - texture(V, uv + Y).x + texture(V, uv - Y).x) * .5 / cell.x, 1); }",
    // xy: how far this drop of colour has travelled. z: ink, teal on one side of the stroke and blue on the other
    ink: "uniform float keep; void main() { vec2 x = uv * size, v = texture(V, uv).xy * dt; vec3 d = texture(D, uv - v / size).xyz; d.xy -= v; float b = brush(x, .34);" +
      "d.z = mix(d.z, clamp(side * 2.2, -1., 1.) * 1.2, b * min(1., length(push) / 5.)); o = vec4(d * keep, 1); }",
    // the surface, as a real wave: every point is pulled towards its neighbours. x: height, y: speed. The edges soak it up, so a ring passes once and nothing comes back
    swell: "uniform vec3 drop; uniform float fade; void main() { vec2 x = uv * size, e = cell / size, s = texture(S, uv).xy;" +
      "float pull = texture(S, uv + vec2(e.x, 0)).x + texture(S, uv - vec2(e.x, 0)).x + texture(S, uv + vec2(0, e.y)).x + texture(S, uv - vec2(0, e.y)).x - 4. * s.x;" +
      "float d = dot(x - drop.xy, x - drop.xy) / .08; s.y = (s.y + 8. * dt * pull / cell.x / cell.x - drop.z * dt * exp(-d)) * exp(-fade * dt); s.x += s.y * dt;" +
      "vec2 w = smoothstep(vec2(-.1), vec2(.55), min(x, size - x)); o = vec4(s * mix(.93, 1., w.x * w.y), 0, 1); }",
    // the CSS gradient, layer by layer, read from where each drop came from
    paint: "uniform sampler2D M; uniform vec3 C[5]; uniform vec2 word; uniform float pad, time;" +
      "float glow(vec2 p, float w, float r, float a, float b, float c) { p.x = mod(p.x, w) - w * .5; float d = length(p / vec2(r, 1.4)); return d < .3 ? mix(a, b, d / .3) : d < .65 ? mix(b, c, (d - .3) / .35) : mix(c, 0., min(1., (d - .65) / .35)); }" +
      "void main() { vec2 q = vec2(uv.x, 1. - uv.y) * word; vec3 d = texture(D, (q + pad) / size).xyz; q += d.xy; vec2 at = (uv * vec2(1, -1) + vec2(0, 1)) * word + pad, e = cell; float h = texture(S, at / size).x;" +
      "vec2 g = vec2(texture(S, (at + vec2(e.x, 0)) / size).x - texture(S, (at - vec2(e.x, 0)) / size).x, texture(S, (at + vec2(0, e.y)) / size).x - texture(S, (at - vec2(0, e.y)) / size).x) / e / 2.; q -= g * .5; vec2 dir = vec2(.9396926, .3420201);" +
      "float s = mod(dot(q - vec2(88. * time + 5.5, word.y * .5), dir) + 5.16831 + word.y * .17101, 10.33662); s = min(s, 10.33662 - s);" +
      "vec3 c = s < 1.24 ? mix(C[0], C[1], s / 1.24) : s < 2.33 ? mix(C[1], C[2], (s - 1.24) / 1.09) : s < 3.62 ? mix(C[2], C[3], (s - 2.33) / 1.29) : mix(C[3], C[4], min(1., (s - 3.62) / 1.55));" +
      "c = mix(c, C[0], glow(q - vec2(56. * time - 6., 0), 14., 3.2, .8, .6, .2)); c = mix(c, C[4], glow(q - vec2(135. * time + 1., word.y), 9., 3.4, .85, .64, .21));" +
      "c = mix(c, d.z > 0. ? C[0] : C[4], smoothstep(0., 1., abs(d.z)));" +
      // the slopes bend the colour under them; the wave itself is a brighter teal, and the side facing up catches a little light
      "c = mix(c, mix(C[0], vec3(1), .3 * C[0].g * C[0].g), 1. - exp(-9. * abs(h))); c += .09 * g.y / (1. + abs(g.y)); o = vec4(c, 1) * texelFetch(M, ivec2(gl_FragCoord.xy), 0).a; }"
  };

  function pair(w, h) {
    var make = function () {
      var tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      ["MIN_FILTER", "MAG_FILTER"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl.LINEAR); });
      ["WRAP_S", "WRAP_T"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl.CLAMP_TO_EDGE); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex: tex, fb: fb };
    };
    return { now: make(), next: make(), w: w, h: h };
  }
  function free(p) { if (p) [p.now, p.next].forEach(function (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); }

  function setup() {
    gl = cv.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return gl = null;
    var compile = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var quad = compile(gl.VERTEX_SHADER, "#version 300 es\nout vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0, 1); }");
    prog = {}; vel = prs = dye = sea = mask = null;
    for (var name in SHADERS) {
      var p = prog[name] = { id: gl.createProgram(), at: {} };
      gl.attachShader(p.id, quad);
      gl.attachShader(p.id, compile(gl.FRAGMENT_SHADER, HEAD + SHADERS[name]));
      gl.linkProgram(p.id);
      if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) return gl = null;
      for (var i = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i--;) { var u = gl.getActiveUniform(p.id, i); p.at[u.name] = { loc: gl.getUniformLocation(p.id, u.name), type: u.type }; }
    }
  }

  function run(name, to, vars) {
    var p = prog[name], unit = 0;
    gl.useProgram(p.id);
    for (var k in p.at) {
      var u = p.at[k], v = vars[k];
      if (u.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v || { V: vel, P: prs, D: dye, S: sea }[k].now.tex); gl.uniform1i(u.loc, unit++); }
      else if (u.type === gl.FLOAT) gl.uniform1f(u.loc, v);
      else gl[u.type === gl.FLOAT_VEC2 ? "uniform2fv" : u.type === gl.FLOAT_VEC3 ? "uniform3fv" : "uniform4fv"](u.loc, v);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.next.fb : null);
    gl.viewport(0, 0, to ? to.w : cv.width, to ? to.h : cv.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (to) { var t = to.now; to.now = to.next; to.next = t; }
  }

  // measure the word, draw its letters where the page has them, and start from still colour
  function fit() {
    var css = getComputedStyle(plume), pen = document.createElement("canvas").getContext("2d"), text = plume.firstChild, r = document.createRange();
    if (plume.getClientRects().length !== 1) return false;
    box = plume.getBoundingClientRect(); em = parseFloat(css.fontSize); dpr = devicePixelRatio * (window.visualViewport ? visualViewport.scale : 1);
    dpr = Math.min(dpr, Math.sqrt(3e6 / box.width / box.height));
    var x = Math.round(box.left * dpr), y = Math.round(box.top * dpr);
    pen.canvas.width = cv.width = Math.round(box.right * dpr) - x; pen.canvas.height = cv.height = Math.round(box.bottom * dpr) - y;
    cv.style.cssText = "width:" + cv.width / dpr + "px;height:" + cv.height / dpr + "px;left:0;top:0";
    if (!cv.parentNode) plume.parentNode.appendChild(cv);
    var o = cv.getBoundingClientRect();
    cv.style.left = x / dpr - o.left + "px"; cv.style.top = y / dpr - o.top + "px";
    plume.parentNode.appendChild(pen.canvas); // on the page, so letters get the same font smoothing as the text
    pen.font = css.fontWeight + " " + em * dpr + "px " + css.fontFamily;
    var probe = document.createElement("span"); // an empty inline block sits on the baseline
    probe.style.cssText = "display:inline-block;width:0;height:0";
    plume.after(probe);
    var base = Math.round(probe.getBoundingClientRect().bottom * dpr) - y;
    probe.remove();
    for (var i = 0; i < text.length; i++) { r.setStart(text, i); r.setEnd(text, i + 1); pen.fillText(text.data[i], r.getBoundingClientRect().left * dpr - x, base); }
    pen.canvas.remove();
    gl.deleteTexture(mask); mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mask);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    [vel, prs, dye, sea].forEach(free);
    wide = box.width / em + PAD * 2; high = box.height / em + PAD * 2;
    var w = Math.round(wide / CELL), h = Math.round(high / CELL);
    vel = pair(w, h); prs = pair(w, h); sea = pair(w, h); dye = pair(w * 3, h * 3); // the eye sees the colour, not the flow, so only the colour is fine-grained
    dye.k = devicePixelRatio;
    return true;
  }
  function colours() {
    var css = getComputedStyle(plume);
    tint = ["--t", "--tc", "--c", "--cb", "--b"].map(function (k) { return css.getPropertyValue(k); }).join(" ").trim().split(/\s+/).map(function (n) { return n / 255; });
  }

  function stop() {
    cancelAnimationFrame(raf); raf = 0; drops = [];
    plume.classList.remove("live");
  }
  function frame(now) {
    if (now - last < 12) return raf = requestAnimationFrame(frame); // 60 a second is plenty on a 120Hz screen
    slow = Math.max(0, slow + (now - last > 40 ? 1 : -1));
    if (slow > 30) { gl = null; return stop(); } // over a second below 25 a second: this machine keeps the CSS gradient
    if (dye.k !== devicePixelRatio && !fit()) return stop();
    var dt = Math.max(1 / 240, Math.min((now - last) / 1000, 1 / 30)), seg = [0, 0, 0, 0], push = [0, 0];
    last = now; idle += dt;
    if (!box) { // the page moved, or the window changed; a phone's address bar sliding away must not cut the motion short
      box = plume.getBoundingClientRect();
      if (Math.abs(box.width - cv.width / dpr) > 1) return stop();
    }
    if (at && from && at !== from) {
      seg = [from, at].reduce(function (all, p) { return all.concat((p.x - box.left) / em + PAD, (p.y - box.top) / em + PAD); }, []);
      var dx = (seg[2] - seg[0]) / dt, dy = (seg[3] - seg[1]) / dt, cap = Math.min(1, 9 / (Math.hypot(dx, dy) || 1));
      path += Math.hypot(seg[2] - seg[0], seg[3] - seg[1]);
      var sway = Math.sin(path * 4.6) * .9; // a stick in water sheds eddies to one side, then the other
      push = [(dx - dy * sway) * cap, (dy + dx * sway) * cap];
      if (near(from, at)) idle = 0;
    }
    from = at;
    if (idle > SETTLE) return stop();
    var vars = { size: [wide, high], cell: [wide / vel.w, high / vel.h], dt: dt, seg: seg, push: push };
    run("flow", vel, vars);
    run("split", prs, vars);
    for (var i = 0; i < 10; i++) run("press", prs, vars);
    run("turn", vel, vars);
    vars.keep = Math.exp(-dt * (.02 + idle * idle * .1));
    run("ink", dye, vars);
    for (var n = Math.ceil(dt / .0045), step = dt / n; n--;) { // short steps, or the wave would outrun the grid
      drops = drops.filter(function (p) { return (p.age += step) < SINK; });
      var p = drops[n % drops.length]; // the drop sinks in over a moment; several at once take turns
      run("swell", sea, { size: vars.size, cell: vars.cell, dt: step, fade: .6, drop: p ? [(p.x - box.left) / em + PAD, (p.y - box.top) / em + PAD, 260 * drops.length * Math.sin(Math.PI * p.age / SINK)] : [0, 0, 0] });
    }
    vars.M = mask; vars["C[0]"] = tint; vars.word = [cv.width / dpr / em, cv.height / dpr / em]; vars.pad = PAD; vars.time = silk.currentTime / 32e3 % 1;
    run("paint", null, vars);
    plume.classList.add("live");
    raf = requestAnimationFrame(frame);
  }

  function near(a, b) {
    var m = PAD * em;
    return Math.max(a.x, b.x) > box.left - m && Math.min(a.x, b.x) < box.right + m && Math.max(a.y, b.y) > box.top - m && Math.min(a.y, b.y) < box.bottom + m;
  }
  function stir(x, y) {
    var was = at; at = { x: x, y: y };
    if (!raf && was) start(was, at);
  }
  function drop(x, y) {
    var p = { x: x, y: y, age: 0 };
    if (!raf) start(p, p);
    if (!raf || !box && !(box = plume.getBoundingClientRect()) || !near(p, p)) return;
    drops.push(p); idle = 0;
  }
  function start(was, to) {
    if (!prog && gl !== null) setup();
    if (!gl || !calm.matches || document.fonts.status !== "loaded" || plume.classList.contains("away")) return;
    if (!box) { box = plume.getBoundingClientRect(); em = parseFloat(getComputedStyle(plume).fontSize); }
    silk = plume.getAnimations()[0];
    if (!silk || !near(was, to) || !fit()) return;
    colours();
    from = was; idle = 0; last = performance.now() - 16;
    raf = requestAnimationFrame(frame);
  }
  var lift = function () { at = from = null; }, quiet = { passive: true };
  addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") stir(e.clientX, e.clientY); }, quiet);
  document.addEventListener("pointerleave", lift);
  var down = null; // a finger may be starting a scroll, so its drop falls when it lifts
  addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") down = e; else if (!e.button) drop(e.clientX, e.clientY); }, quiet);
  addEventListener("pointerup", function (e) { if (down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 8) drop(e.clientX, e.clientY); down = null; }, quiet);
  addEventListener("pointercancel", function () { down = null; }, quiet);
  addEventListener("touchmove", function (e) { stir(e.touches[0].clientX, e.touches[0].clientY); }, quiet);
  ["touchstart", "touchend", "touchcancel"].forEach(function (k) { addEventListener(k, lift, quiet); });
  ["scroll", "resize"].forEach(function (k) { addEventListener(k, function () { box = null; }, quiet); });
  calm.addEventListener("change", stop);
  new MutationObserver(function () { if (raf) colours(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); gl = null; });
  cv.addEventListener("webglcontextrestored", function () { prog = null; gl = undefined; });
})();
