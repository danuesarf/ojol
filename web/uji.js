// Berapa gambar yang bisa ditampilkan chip ini sebelum grafisnya putus, dan cara menampilkan mana yang bertahan
(function () {
  var $ = function (i) { return document.getElementById(i); }, KEY = 'ojol.uji', MAX = 12000, W = 539, H = 959, st;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } st = st || { r: [], run: null };
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  var T = [['tampil kosong', 0, 0], ['tampil + 110 benda', 110, 0], ['salin + 110 benda', 110, 1]];
  var show = function () { $('r').textContent = T.map(function (t, i) { var r = st.r[i]; return (i + 1) + ') ' + t[0] + ': ' + (r ? r : '-'); }).join('\n') + (st.gpu ? '\n' + st.gpu : ''); };
  if (st.run) { st.r[st.run.i] = 'halaman mati di ' + st.run.n + ' gambar'; st.run = null; save(); }
  function next() {
    show(); var i = 0; while (st.r[i]) i++; if (i >= T.length) { $('s').textContent = 'Selesai. Tekan Salin hasil.'; return; }
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, depth: true, antialias: false }); if (!gl) { $('s').textContent = 'Browser lagi menahan 3D, menunggu'; setTimeout(next, 5000); return; }
    var x = gl.getExtension('WEBGL_debug_renderer_info'); if (x) st.gpu = gl.getParameter(x.UNMASKED_RENDERER_WEBGL); cv.width = W; cv.height = H; var copy = T[i][2], many = T[i][1], out = cv, g, im, to, b = [], k = 0;
    if (copy) { out = document.createElement('canvas'); out.width = W; out.height = H; g = out.getContext('2d', { alpha: false, willReadFrequently: true }); im = new ImageData(W, H); to = new Uint8Array(im.data.buffer); for (var q = 0; q < 2; q++) { b[q] = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b[q]); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 4, gl.STREAM_READ); } }
    $('c').textContent = ''; $('c').appendChild(out); var p = gl.createProgram(); [[gl.VERTEX_SHADER, '#version 300 es\nuniform vec4 u; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))-.5; gl_Position=vec4(p*.1+u.xy,0.,1.); }'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform vec4 c; out vec4 o; void main(){ o=c; }']].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o); }); gl.linkProgram(p); gl.useProgram(p);
    var u = gl.getUniformLocation(p, 'u'), c = gl.getUniformLocation(p, 'c'), n = 0, t0 = performance.now(), over = false; st.run = { i: i, n: 0 }; save();
    var end = function (w) { if (over) return; over = true; st.r[i] = w + ', ' + n + ' gambar, ' + Math.round((performance.now() - t0) / 1000) + ' dtk'; st.run = null; save(); var l = gl.getExtension('WEBGL_lose_context'); if (l && !gl.isContextLost()) l.loseContext(); $('c').textContent = ''; setTimeout(next, 3000); };
    cv.addEventListener('webglcontextlost', function () { end('PUTUS'); });
    (function f() {
      if (over) return; if (gl.isContextLost()) { end('PUTUS'); return; } var a = n / 60; gl.viewport(0, 0, W, H); gl.clearColor(.1, .3 + .2 * Math.sin(a), .2, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); for (var j = 0; j < many; j++) { gl.uniform4f(u, Math.sin(a + j) * .9, Math.cos(a * .7 + j * 1.7) * .9, 0, 0); gl.uniform4f(c, j / many, .7, .2, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (copy) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b[k]); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); k ^= 1; if (n) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b[k]); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, to); g.putImageData(im, 0, 0); } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
      if (++n % 120 === 0) { st.run = { i: i, n: n }; save(); $('s').textContent = T[i][0] + ': ' + n + ' dari ' + MAX; } if (n >= MAX) end('TAHAN'); else requestAnimationFrame(f);
    })();
  }
  addEventListener('pagehide', function () { if (st.run) { st.run = null; save(); } });
  $('u').onclick = function () { localStorage.removeItem(KEY); st.run = null; st.r = []; location.reload(); };
  $('k').onclick = function () { var b = this, t = 'Uji grafis Ojol\n' + $('r').textContent; navigator.clipboard.writeText(t).then(function () { b.textContent = 'Tersalin'; }, function () { b.textContent = 'Gagal, tahan teksnya buat menyalin'; }); }; next();
})();
