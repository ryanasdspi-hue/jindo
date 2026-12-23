/* The opening: a dark room, the smile comes on first, then a bar of light passes over the robot and leaves its edges lit.
   The robot is one still picture rendered once per lamp (open/*.webp). Light adds up, so the page can mix the lamps
   freely on the graphics card: nothing is a video, it stays sharp on a high-resolution screen and runs at full frame rate.
   Scrolling turns all lamps up until the room is as bright as the hospital corridor, where the film begins. */
(() => {
  const sec = document.querySelector('#open'); if (!sec) return;
  const stage = sec.querySelector('.dawn__stage'), cv = sec.querySelector('.dawn__light'), copy = sec.querySelector('.dawn__copy'), tag = sec.querySelector('.dawn__tag');
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BOX = [0, 0.42, 1, 1];                       // the part of the rendered picture that the files hold (x0, y0, x1, y1)
  const RIM = ['back', 'right', 'left', 'front'], BAR = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];
  const NAMES = ['smile', ...RIM, ...BAR, 'glow'], N = NAMES.length;
  const GAIN = window.JINDO_LAMPS || {};             // js/opening.gain.js: how far each file was brightened to keep its dark tones
  const mix = (a, b, k) => a + (b - a) * k, sat = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = sat(x); return x * x * (3 - 2 * x); };
  let cap = 2, slow = 0, seen = 0, lastT = 0, W = 0, H = 0, D = 1, rect = [0, 0, 1, 1];

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; D = Math.min(devicePixelRatio || 1, cap);
    const tall = W < 820 && H > W, w = tall ? Math.max(W * 2.2, H * 1.02) : Math.min(Math.max(W * 1.222, H * 1.95), H * 2.1), h = w * 9 / 16;
    rect = tall ? [W * 0.985 - w * 0.905, H * 0.955 - h * 0.93, w, h] : [W - w * 0.96, H - h * 0.868, w, h];
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  }

  /* ---- pictures: from the server as files; from disk the same pictures come as a script, because file:// pages may not read files into WebGL ---- */
  const disk = location.protocol === 'file:';
  const packed = disk ? new Promise((res) => { const s = document.createElement('script'); s.src = 'open/lamps.data.js'; s.onload = () => res(window.__JINDO_LAMPS); s.onerror = () => res(null); document.head.appendChild(s); }) : null;
  async function picture(n) {
    const small = BAR.includes(n) && innerWidth < 820, f = `open/${n}${small ? '-s' : ''}.webp?v=2`, im = new Image();
    if (!disk && window.createImageBitmap) try { return await createImageBitmap(new Blob([await JindoLoad.bytes(f)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { /* take the plain way below */ }
    im.src = disk ? ((await packed) || {})[n] : f; im.decoding = 'async'; await im.decode(); return im;
  }

  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) {                                         // no WebGL: the finished picture, still
    const c2 = cv.getContext('2d'), im = new Image(), put = () => { layout(); if (c2 && im.complete) { c2.fillStyle = '#000208'; c2.fillRect(0, 0, cv.width, cv.height); c2.drawImage(im, rect[0] * D, (rect[1] + BOX[1] * rect[3]) * D, rect[2] * D, (1 - BOX[1]) * rect[3] * D); } };
    im.onload = put; im.src = 'open/still.webp'; addEventListener('resize', put);
  }
  let prog = null, U = null; const tex = [], on = NAMES.map(() => 0), weight = new Float32Array(N), gain = new Float32Array(NAMES.map((n) => GAIN[n] || 1));
  function build() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float;
      uniform vec2 res;uniform vec4 rect;uniform vec4 box;uniform float w[${N}];uniform float g[${N}];uniform sampler2D t[${N}];uniform float up,flood;
      vec3 lin(vec3 c){return c*c*(.7*c+.3);}
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),q=(px-rect.xy)/rect.zw,uv=(q-box.xy)/(box.zw-box.xy);
        vec3 c=vec3(0.),halo=vec3(0.);
        if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
          ${NAMES.map((n, i) => `if(w[${i}]>.001)${n === 'glow' ? 'halo' : 'c'}+=lin(texture2D(t[${i}],uv).rgb)*g[${i}]*w[${i}];`).join('\n          ')}
          float e=smoothstep(0.,.05,uv.x)*smoothstep(0.,.05,1.-uv.x)*smoothstep(0.,.10,uv.y)*smoothstep(0.,.06,1.-uv.y);c*=e;halo*=e;
        }
        c=c*up;
        float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;          // same dark toe as the renderer's own view
        c+=halo*vec3(.72,.95,1.25)*up+vec3(.00006,.00035,.0016);
        float m=max(c.r,max(c.g,c.b));if(m>.7){float n=1.-.09/(m-.7+.3);c*=n/m;}
        c=mix(c,vec3(.50,.485,.455),flood);
        c=pow(c,vec3(1./2.2));c+=(rnd(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(c,1.);
      }`));
    gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const k of ['res', 'rect', 'box', 'up', 'flood']) U[k] = gl.getUniformLocation(prog, k); U.w = gl.getUniformLocation(prog, 'w[0]'); U.g = gl.getUniformLocation(prog, 'g[0]');
    gl.uniform1iv(gl.getUniformLocation(prog, 't[0]'), new Int32Array(NAMES.map((_, i) => i)));
    NAMES.forEach((_, i) => { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); });
  }
  const born = NAMES.map(() => Infinity);
  const TINY = window.JINDO_TINY || {}, tiny = async (n) => { const im = new Image(); im.src = 'data:image/webp;base64,' + TINY[n]; await im.decode(); return window.createImageBitmap && !disk ? createImageBitmap(im, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : im; };
  async function load() {
    const sharp = new Set();
    const put = async (i, small) => {
      const im = await (small ? tiny : picture)(NAMES[i]).catch(() => null); if (!im || !im.width) return;
      if (small && sharp.has(i)) return; if (!small) sharp.add(i);
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); if (im.close) im.close();
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      born[i] = performance.now(); wake();
    };
    // small versions of all lamps travel with the script, so the light can come on at once; the sharp ones replace them one by one
    if (Object.keys(TINY).length === N) Promise.all(NAMES.map((_, i) => put(i, true))).then(() => { if (!t0) t0 = performance.now(); if (!t1) t1 = t0 + 250; wake(); });
    await Promise.all([put(0), put(N - 1)]); if (!t0) t0 = performance.now();
    await Promise.all(NAMES.map((_, i) => i && i < N - 1 ? put(i) : 0)); if (!t1) t1 = Math.max(performance.now(), t0 + 1000); wake(); dispatchEvent(new Event('jindo:lamps'));
  }

  /* ---- the light ---- */
  let t0 = 0, t1 = 0, raf = 0, ptr = null, ptrAt = -1e9, barAt = 5.5, barLvl = 0, drawnP = -1;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { ptr = e.clientX / innerWidth; ptrAt = performance.now(); }, { passive: true });
  const prog01 = () => scrollY / Math.max(1, innerHeight);
  function lamps(now, p) {
    const a = t0 ? (calm ? 9 : (now - t0) / 1000) : 0, b = t1 ? (calm ? 9 : (now - t1) / 1000) : 0;
    const breathe = calm ? 1 : 1 + 0.07 * Math.sin(now / 1000 * 1.5);
    const s = ease(a / 0.7) * breathe; weight[0] = s; weight[N - 1] = s * 0.9;
    const rise = ease((p - 0.12) / 0.5);
    // back edge first, then the sides, the front last, following the bar of light
    [[0.5, 1.6], [1.3, 1.2], [1.2, 1.4], [1.9, 1.3]].forEach(([d, l], i) => { weight[1 + i] = ease((b - d) / l) * (1 + rise * 1.5); });
    let at, lvl;
    if (!calm && b < 3.4) { at = mix(-1, 8.2, ease((b - 0.1) / 3.1)); lvl = 1.5 * ease(b / 0.4); barAt = at; barLvl = lvl; }
    else {
      const free = calm || now - ptrAt > 2500 || ptr === null, cyc = ((now - t1) / 1000 - 3.4) % 9;
      const want = free ? (cyc > 5 ? mix(-1, 8.2, ease((cyc - 5) / 4)) : 8.2) : mix(-0.5, 7.5, ptr), wl = calm ? 0 : free ? (cyc > 5 ? 0.55 : 0) : 0.7;
      if (free && cyc > 5 && cyc < 5.1) barAt = -1;
      barAt = mix(barAt, want, free ? 0.2 : 0.07); barLvl = mix(barLvl, wl, 0.05);
      at = barAt; lvl = barLvl;
    }
    for (let i = 0; i < BAR.length; i++) { const d = (i - at) / 0.85; weight[5 + i] = lvl * Math.exp(-d * d) + rise * 1.4; }
  }
  function frame(now) {
    raf = 0;
    // a weak graphics card gets fewer pixels rather than a slow picture
    if (t1 && lastT && now - lastT < 200) { seen++; if (now - lastT > 27) slow++; if (seen === 45) { if (slow > 25 && cap > 1) { cap = cap > 1.5 ? 1.5 : 1; layout(); } seen = slow = 0; } } lastT = now;
    const p = prog01(), off = sec.classList.contains('nv-off'), live = !off && p < 1.06;
    root.classList.toggle('dawn-on', live && p < 0.62);
    stage.style.visibility = live ? 'visible' : 'hidden';
    if (!live) { drawnP = -1; return; }
    const k = ease(p / 0.34); copy.style.opacity = 1 - k; copy.style.transform = `translate3d(0,${(-46 * k).toFixed(1)}px,0)`; copy.style.pointerEvents = k > 0.5 ? 'none' : ''; tag.style.opacity = 1 - k;
    stage.style.opacity = 1 - ease((p - 0.74) / 0.3);
    if (gl && prog && !document.hidden) {
      lamps(now, p);
      const z = calm ? 1 : 1 + 0.035 * (1 - ease((now - (t0 || now)) / 4200)) + 0.05 * p, ox = rect[0] + rect[2] * 0.78, oy = rect[1] + rect[3] * 0.72;
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.res, cv.width, cv.height);
      gl.uniform4f(U.rect, (ox + (rect[0] - ox) * z) * D, (oy + (rect[1] - oy) * z) * D, rect[2] * z * D, rect[3] * z * D); gl.uniform4f(U.box, ...BOX);
      gl.uniform1fv(U.w, weight); gl.uniform1fv(U.g, gain); gl.uniform1f(U.up, 1 + 16 * Math.pow(ease((p - 0.2) / 0.55), 2)); gl.uniform1f(U.flood, ease((p - 0.42) / 0.36));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      window.__dawn = { p, at: barAt, ready: born.filter((x) => x < Infinity).length };
    }
    if (!calm || drawnP !== p) { drawnP = p; wake(); }
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  layout(); addEventListener('resize', () => { layout(); wake(); }); addEventListener('scroll', wake, { passive: true });
  addEventListener('hashchange', wake); document.addEventListener('visibilitychange', wake); new MutationObserver(wake).observe(sec, { attributes: true, attributeFilter: ['class'] });
  if (gl) {
    build();
    let lit = false;                                 // the lamps are downloaded only for chapter 01, and leave the graphics card with it
    addEventListener('jindo:chapter', (e) => {
      if (e.detail === 'story') { if (!lit) { lit = true; load(); } }
      else if (lit && t1) { lit = false; tex.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); }); }
    });
    if (/^$|^#(story|top|open|film)$/.test(location.hash)) { lit = true; load(); }                 // chapter 01 is opening: do not wait for the other scripts
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); prog = null; }); cv.addEventListener('webglcontextrestored', () => { build(); load(); });
  }
  wake();
})();
