/* =========================================================
   .Tori — elastic wordmark
   The hero ".Tori" behaves like a sheet of rubber: moving the cursor
   across it drags the letters along, and they wobble back into place.
   The outline is drawn into a texture and rendered on a WebGL mesh
   whose vertices are springs.
   ========================================================= */
(function () {
  'use strict';

  var host = document.querySelector('.wordmark--hero');
  if (!host) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var svg = host.querySelector('svg');
  var canvas = document.createElement('canvas');
  canvas.className = 'wordmark__gl';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return;

  /* ---------- tuning ---------- */
  var PAD_X = 190, PAD_Y = 120;   // room around the word for it to stretch into
  var GX = 56, GY = 26;           // mesh resolution
  var RADIUS = 60;                // how far the cursor's pull reaches (px)
  var PULL = 0.4;                // how strongly the cursor drags the sheet
  var SPRING = 0.04;              // pull back to rest
  var TENSION = 0.16;             // how much neighbours drag each other
  var MAX = 100;                   // furthest a point may be pulled (px)
  var DAMP = 0.85;                // friction (lower = settles faster)

  var W = 190 + PAD_X * 2, H = 80 + PAD_Y * 2;    // css px, svg is 190×80
  var dpr = 2;   // texture is always drawn at 2× so the thin outline stays crisp
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  canvas.style.left = (-PAD_X) + 'px'; canvas.style.top = (-PAD_Y) + 'px';

  /* ---------- texture: the outlined word ---------- */
  function drawTexture() {
    var t = document.createElement('canvas');
    t.width = W * dpr; t.height = H * dpr;
    var c = t.getContext('2d');
    c.scale(dpr, dpr);
    var cs = getComputedStyle(svg.querySelector('text'));
    c.font = '700 100px ' + cs.fontFamily;
    if ('letterSpacing' in c) c.letterSpacing = '-2px';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.lineWidth = parseFloat(cs.strokeWidth) || 1.1;
    c.strokeStyle = cs.stroke || '#000';
    // svg text: x = 95, baseline y = 72 inside a 190×80 box
    c.strokeText('.Tori', PAD_X + 95, PAD_Y + 72);
    return t;
  }

  /* ---------- GL setup ---------- */
  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
  }
  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER,
    'attribute vec2 p; attribute vec2 uv; varying vec2 v;' +
    'void main(){ v = uv; gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER,
    'precision mediump float; varying vec2 v; uniform sampler2D t;' +
    'void main(){ gl_FragColor = texture2D(t, v); }'));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  var N = (GX + 1) * (GY + 1);
  var rest = new Float32Array(N * 2);   // css px
  var disp = new Float32Array(N * 2);
  var vel = new Float32Array(N * 2);
  var pos = new Float32Array(N * 2);    // clip space
  var uvs = new Float32Array(N * 2);
  for (var j = 0; j <= GY; j++) {
    for (var i = 0; i <= GX; i++) {
      var k = j * (GX + 1) + i;
      rest[k * 2] = (i / GX) * W;
      rest[k * 2 + 1] = (j / GY) * H;
      uvs[k * 2] = i / GX;
      uvs[k * 2 + 1] = j / GY;
    }
  }
  var idx = [];
  for (j = 0; j < GY; j++) {
    for (i = 0; i < GX; i++) {
      var a = j * (GX + 1) + i, b = a + 1, c2 = a + GX + 1, d = c2 + 1;
      idx.push(a, b, c2, b, d, c2);
    }
  }
  var ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

  var pb = gl.createBuffer();
  var locP = gl.getAttribLocation(prog, 'p');
  gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(locP);
  gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);

  var ub = gl.createBuffer();
  var locUV = gl.getAttribLocation(prog, 'uv');
  gl.bindBuffer(gl.ARRAY_BUFFER, ub);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(locUV);
  gl.vertexAttribPointer(locUV, 2, gl.FLOAT, false, 0, 0);

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, canvas.width, canvas.height);

  /* ---------- simulation ---------- */
  var running = false;

  function render() {
    for (var k = 0; k < N; k++) {
      pos[k * 2] = ((rest[k * 2] + disp[k * 2]) / W) * 2 - 1;
      pos[k * 2 + 1] = 1 - ((rest[k * 2 + 1] + disp[k * 2 + 1]) / H) * 2;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }

  function step() {
    var energy = 0, cols = GX + 1;
    for (var j = 0; j <= GY; j++) {
      for (var i = 0; i <= GX; i++) {
        var k = j * cols + i;
        for (var ax = 0; ax < 2; ax++) {
          var o = k * 2 + ax, d = disp[o];
          // neighbours (edges are pinned to rest by treating outside as 0)
          var sum = (i > 0 ? disp[o - 2] : 0) + (i < GX ? disp[o + 2] : 0) +
                    (j > 0 ? disp[o - cols * 2] : 0) + (j < GY ? disp[o + cols * 2] : 0);
          var acc = -SPRING * d + TENSION * (sum / 4 - d);
          var v = (vel[o] + acc) * DAMP;
          var nd = d + v;
          if (nd > MAX) { nd = MAX; v *= 0.5; } else if (nd < -MAX) { nd = -MAX; v *= 0.5; }
          vel[o] = v;
          disp[o] = nd;
          energy += v * v + d * d * 0.01;
        }
      }
    }
    render();
    if (energy > 0.002) requestAnimationFrame(step);
    else { disp.fill(0); vel.fill(0); render(); running = false; }
  }

  function kick() {
    if (!running) { running = true; requestAnimationFrame(step); }
  }

  var last = null;
  function onMove(x, y) {
    var r = canvas.getBoundingClientRect();
    var px = x - r.left, py = y - r.top;
    if (last) {
      var dx = x - last.x, dy = y - last.y;
      // only react when the cursor is over (or near) the word itself
      if (px > PAD_X - 60 && px < W - PAD_X + 60 && py > PAD_Y - 50 && py < H - PAD_Y + 50) {
        var s2 = 2 * RADIUS * RADIUS;
        dx = Math.max(-40, Math.min(40, dx)); dy = Math.max(-40, Math.min(40, dy));
        for (var k = 0; k < N; k++) {
          var ex = rest[k * 2] + disp[k * 2] - px, ey = rest[k * 2 + 1] + disp[k * 2 + 1] - py;
          var w = Math.exp(-(ex * ex + ey * ey) / s2);
          if (w < 0.01) continue;
          vel[k * 2] += dx * w * PULL;
          vel[k * 2 + 1] += dy * w * PULL;
        }
        kick();
      }
    }
    last = { x: x, y: y };
  }

  window.addEventListener('pointermove', function (e) { onMove(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('pointerleave', function () { last = null; });
  window.addEventListener('touchend', function () { last = null; }, { passive: true });

  /* ---------- hand over from the SVG once the intro has drawn ---------- */
  function start() {
    var t = drawTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
    render();
    host.appendChild(canvas);
    host.classList.add('is-elastic');
  }

  var fontReady = document.fonts && document.fonts.load
    ? document.fonts.load('700 100px Figtree').catch(function () {})
    : Promise.resolve();
  var introDone = new Promise(function (res) {
    var text = svg.querySelector('text');
    var t = setTimeout(res, 2600);
    text.addEventListener('animationend', function () { clearTimeout(t); res(); }, { once: true });
  });
  Promise.all([fontReady, introDone]).then(start);
})();
