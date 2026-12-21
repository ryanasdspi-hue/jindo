/* Jindo site engine. No libraries. Everything scroll-driven is eased toward the real scroll position each frame. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const upright = () => innerHeight > innerWidth * 1.15;

  /* ---- Asset manifest. Fill in when renders arrive; empty entries draw a neutral stand-in. ----
     seq: { dir, count, ext, pad }  ->  dir/0000.webp … ; add dirV for the portrait set. */
  const ASSETS = {
    seq: { B: { dir: 'img/atlas/b', count: 160, ext: 'webp', pad: 4, face: true }, E: { dir: 'img/atlas/e', count: 4, ext: 'webp', pad: 4 }, G: { dir: 'img/atlas/g', count: 60, ext: 'webp', pad: 4, bg: '#000', face: true }, K: { dir: 'img/atlas/k2', count: 60, ext: 'webp', pad: 4, bg: '#000', face: true } },
    img: { A: 'img/atlas/a/still.webp', L1: 'img/atlas/fill/l1.webp', L2: 'img/atlas/fill/l2.webp', L3: 'img/atlas/fill/l3.webp', L4: 'img/atlas/fill/l4.webp', M: 'img/atlas/fill/m2.webp', C1: 'img/atlas/white/c1.webp', C2: 'img/atlas/white/c2.webp', C3: 'img/atlas/white/c3.webp', D1: 'img/atlas/white/d1.webp', D2: 'img/atlas/white/d2.webp', F1: 'img/atlas/fill/f1b.webp', F2: 'img/atlas/fill/f2.webp', F3: 'img/atlas/fill/f3.webp', F4: 'img/atlas/fill/f4b.webp', F5: 'img/atlas/fill/f5b.webp', A2: 'img/atlas/b/0118.webp', I1: 'img/atlas/ui/i1.svg', I2: 'img/atlas/ui/i2.svg', I3: 'img/atlas/ui/i3.svg', I4: 'img/atlas/ui/i4.svg' },          // 'A': 'img/atlas/a.mp4', 'L1': 'img/atlas/l1.webp', …
    // stills that show the robot's face: the live display is drawn onto them (map: facemap.json entry)
    face: { M: { map: ['stills', 'M'], order: 'ready,glide,bed,lift,arrival' }, F4: { map: ['stills', 'F4'], order: 'ready,arrival' }, F5: { map: ['stills', 'M'], img: 'M', crop: [0.6, 0.5, 0.98, 1], order: 'ready,glide,bed,lift,arrival' }, A2: { map: ['B', 118], blackout: true, order: 'ready,lift' } },
    mosaic: 'img/atlas/fill/j.webp'      // 'img/atlas/j.webp'
  };

  /* ---- stills / clips into slots ---- */
  $$('[data-asset]').forEach((el) => {
    const src = ASSETS.img[el.dataset.asset]; if (!src || el.tagName === 'CANVAS' || ASSETS.face[el.dataset.asset]) return;
    const v = /\.(mp4|webm)$/.test(src), m = document.createElement(v ? 'video' : 'img');
    if (v) { m.muted = true; m.playsInline = true; m.loop = el.dataset.asset !== 'A'; m.autoplay = !reduce; m.controls = reduce; }
    m.src = src; m.alt = ''; el.textContent = ''; el.appendChild(m);
  });

  /* ---- reveal on enter ---- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rv').forEach((el) => io.observe(el));

  /* ---- image sequence on a canvas ---- */
  /* ---- live visor display: Codex's display texture (running in a small hidden frame, face-src.html) is
     warped onto the visor of every picture that shows the robot's face. Grids come from the Blender cameras,
     or for the stills from a camera fitted to the old eyes (img/atlas/facemap.json). ---- */
  let faceMap = null;
  let fmAsked = false; const askFaceMap = () => { if (fmAsked) return; fmAsked = true; fetch('img/atlas/facemap.json').then((r) => r.json()).then((j) => { faceMap = j; }).catch(() => {}); };
  const faceTri = (ctx, img, s0, s1, s2, d0, d1, d2) => {
    // affine map from a texture triangle (texture px) to a picture triangle
    const [x0, y0] = s0, [x1, y1] = s1, [x2, y2] = s2, [u0, v0] = d0, [u1, v1] = d1, [u2, v2] = d2;
    const den = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!den) return;
    if (Math.sign((u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)) !== Math.sign(den)) return; // faces away from the camera
    const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / den, b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / den;
    const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / den, d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / den;
    const sx = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - 2), sy = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - 2);
    const sw = Math.min(img.width, Math.ceil(Math.max(x0, x1, x2)) + 2) - sx, sh = Math.min(img.height, Math.ceil(Math.max(y0, y1, y2)) + 2) - sy;
    if (sw <= 0 || sh <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(u0, v0); ctx.lineTo(u1, v1); ctx.lineTo(u2, v2); ctx.closePath(); ctx.clip();
    ctx.setTransform(a, b, c, d, u0 - a * x0 - c * y0, v0 - b * x0 - d * y0); ctx.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh); ctx.restore();
  };
  const faceTex = (src) => { try { const w = src && src.contentWindow; return w && w.jindoAtlas ? [w.jindoAtlas, w.jindoQ || 3] : null; } catch (e) { return null; } };
  // g: grid points, sc: corners of the old inner screen, both 0..1 of the picture placed at ox, oy, w, h.
  // Returns the display's centre and width in canvas px when it faces the camera.
  const paintFace = (ctx, src, g, sc, ox, oy, w, h, blackout) => {
    const t = faceMap && g && sc && faceTex(src); if (!t) return null;
    const [tex, Q] = t, rows = faceMap.rows, cols = faceMap.cols, nc = cols.length;
    const X = (k) => ox + sc[2 * k] * w, Y = (k) => oy + sc[2 * k + 1] * h;
    const facing = (X(1) - X(0)) * (Y(3) - Y(0)) - (Y(1) - Y(0)) * (X(3) - X(0)) < 0;
    const cx = (X(0) + X(1) + X(2) + X(3)) / 4, cy = (Y(0) + Y(1) + Y(2) + Y(3)) / 4, span = Math.hypot(X(1) - X(0), Y(1) - Y(0));
    if (span < 3) return null;
    ctx.save();
    if (blackout && facing) { // the old eyes on the inner screen of the rendered frames
      ctx.fillStyle = '#020305'; ctx.beginPath();
      for (let k = 0; k < 4; k++) { const x = cx + (X(k) - cx) * 1.04, y = cy + (Y(k) - cy) * 1.12; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    const P = (k) => [ox + g[2 * k] * w, oy + g[2 * k + 1] * h];
    for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < nc; c++) {
      const s00 = [cols[c] * Q, rows[r] * Q], s01 = [cols[c + 1] * Q, rows[r] * Q], s10 = [cols[c] * Q, rows[r + 1] * Q], s11 = [cols[c + 1] * Q, rows[r + 1] * Q];
      const d00 = P(r * nc + c), d01 = P(r * nc + c + 1), d10 = P((r + 1) * nc + c), d11 = P((r + 1) * nc + c + 1);
      faceTri(ctx, tex, s00, s01, s11, d00, d01, d11); faceTri(ctx, tex, s00, s11, s10, d00, d11, d10);
    }
    ctx.restore();
    return facing ? [cx, cy, span] : null;
  };
  const faceAt = (cv, fc) => { if (!fc || !cv.width) return null; const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + fc[0] * k, r.top + fc[1] * k, fc[2] * k]; };

  class Seq {
    constructor(cv, key, stand) {
      this.cv = cv; this.ctx = cv.getContext('2d'); this.key = key; this.stand = stand; this.p = -1; this.imgs = []; this.want = false;
      const c = ASSETS.seq[key]; this.cfg = c;
      new IntersectionObserver((es) => { if (es[0].isIntersecting && !this.want) { this.want = true; askFaceMap(); this.load(); } }, { rootMargin: '250% 0px' }).observe(cv);
    }
    load() {
      const c = this.cfg; if (!c) return;
      const dir = upright() && c.dirV ? c.dirV : c.dir, pad = c.pad || 4;
      const near = Math.round(Math.max(0, this.p) * (c.count - 1)), seen = new Set(), order = [];
      for (let s = 16; s >= 1; s >>= 1) { const pass = []; for (let i = 0; i < c.count; i += s) if (!seen.has(i)) { seen.add(i); pass.push(i); } pass.sort((a, b) => Math.abs(a - near) - Math.abs(b - near)); order.push(...pass); } // coarse first, nearest first
      order.forEach((i) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { this.imgs[i] = im; this.p = -1; }; im.src = `${dir}/${String(i).padStart(pad, '0')}.${c.ext || 'webp'}`; });
    }
    size() { const cw = this.cv.clientWidth || 1, d = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1920 / cw)), w = cw * d | 0, h = this.cv.clientHeight * d | 0; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.p = -1; } }
    draw(p) {
      this.size(); if (!this.cfg?.face && Math.abs(p - this.p) < 0.0004) return; this.p = p;
      const { ctx, cv } = this, W = cv.width, H = cv.height;
      if (this.cfg) {
        let i = Math.round(p * (this.cfg.count - 1)), j = i, im = this.imgs[i];
        for (let k = 1; !im && k < this.cfg.count; k++) { if (this.imgs[i - k]) { j = i - k; im = this.imgs[j]; } else if (this.imgs[i + k]) { j = i + k; im = this.imgs[j]; } }
        this.faceC = null;
        if (im) { const s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
          const fm = this.cfg.face && faceMap && faceMap[this.key]; if (fm) { this.src = this.src || (this.cv.closest('.pin') && this.cv.closest('.pin').querySelector('.facesrc')); this.faceC = paintFace(ctx, this.src, fm.frames[j], fm.screen[j], (W - w) / 2, (H - h) / 2, w, h, true); } }
        else { ctx.fillStyle = this.cfg.bg || '#E3E3E1'; ctx.fillRect(0, 0, W, H); this.p = -1; }
        return;
      }
      this.stand(ctx, W, H, p);
    }
    faceAt() { return faceAt(this.cv, this.faceC); }
  }

  /* ---- stand-ins: plain shapes that show the timing of each sequence until the renders exist ---- */
  const label = (ctx, W, H, t, col) => { ctx.fillStyle = col; ctx.font = `${Math.max(10, W / 150)}px Plex, monospace`; ctx.textAlign = 'center'; ctx.fillText(t.toUpperCase(), W / 2, H - H * 0.06); };
  const slab = (ctx, cx, cy, len, th, ang, fill) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillStyle = fill; const r = th / 2.2; ctx.beginPath(); ctx.roundRect(-len / 2, -th / 2, len, th, r); ctx.fill(); ctx.restore(); };
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  const G = [227, 227, 225], K = [0, 0, 0];
  const stand = {
    B(ctx, W, H, p) { ctx.fillStyle = mix(G, G, 0); ctx.fillRect(0, 0, W, H); const len = lerp(.42, .66, ss(0, .5, p)) * W, a = lerp(-.12, .5, ss(.5, 1, p)); slab(ctx, W / 2, H * .52, len, W * .07, a, '#B9BBBD'); slab(ctx, W / 2, H * .52, len * .34, W * .07, a, '#A7AAAE'); label(ctx, W, H, 'Sequence B · 160 frames · extend, then turn · light studio', '#77787C'); },
    E(ctx, W, H, p) { ctx.fillStyle = mix(G, K, ss(.45, 1, p)); ctx.fillRect(0, 0, W, H); const len = W * .6, th = W * .075; ctx.globalAlpha = 1; slab(ctx, W / 2, H / 2, len * .96, th * .5, 0, '#4B4E55'); for (let i = -2; i <= 2; i++) slab(ctx, W / 2 + i * len * .19, H / 2, len * .1, th * .7, 0, '#6F88A9'); ctx.globalAlpha = 1 - ss(.1, .7, p); slab(ctx, W / 2, H / 2, len, th, 0, '#B9BBBD'); ctx.globalAlpha = 1; label(ctx, W, H, 'Sequence E · 160 frames · shell fades to internals · light to dark', mix([119, 120, 124], [154, 155, 160], p)); },
    G(ctx, W, H, p) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const s = lerp(.5, 1.5, ss(0, 1, p)), y = lerp(H * 1.05, H * .5, ss(0, .8, p)); const g = ctx.createRadialGradient(W / 2, y, 0, W / 2, y, W * .5 * s); g.addColorStop(0, '#20242C'); g.addColorStop(1, '#000'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#8AA6C6'; ctx.lineWidth = W * .012 * s; ctx.lineCap = 'round'; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(W / 2 + d * W * .09 * s, y + W * .02 * s, W * .04 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }); label(ctx, W, H, 'Sequence G · 60 frames · dark macro push-in on the display', '#55575c'); },
    K(ctx, W, H, p) { const t = ss(.25, .8, p); ctx.fillStyle = mix(K, G, t); ctx.fillRect(0, 0, W, H); const s = lerp(9, 1, ss(0, .85, p)), cx = lerp(W / 2, W * .68, ss(.6, 1, p)); ctx.fillStyle = '#17191d'; ctx.beginPath(); ctx.roundRect(cx - W * .17 * s, H / 2 - W * .06 * s, W * .34 * s, W * .12 * s, W * .03 * s); ctx.fill(); ctx.strokeStyle = '#8AA6C6'; ctx.lineWidth = W * .006 * s; ctx.lineCap = 'round'; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(cx + d * W * .045 * s, H / 2 + W * .012 * s, W * .02 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }); label(ctx, W, H, 'Sequence K · 100–120 frames · pull back from the display · dark to light', mix([90, 90, 94], [119, 120, 124], t)); }
  };
  const seqs = {}; $$('canvas[data-seq]').forEach((cv) => { const k = cv.dataset.seq; seqs[k] = new Seq(cv, k, stand[k]); });

  /* ---- stills that show the face: picture plus live display on one canvas ---- */
  const stills = []; let stillRun = false;
  const stillLoop = () => {
    if (stillRun) return; stillRun = true; let last = 0;
    const step = (now) => { const live = stills.filter((x) => x.vis); if (!live.length) { stillRun = false; return; } if (now - last > 30) { last = now; live.forEach((x) => x.draw()); } requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  class FaceStill {
    constructor(el, cfg) {
      this.cfg = cfg; this.cv = document.createElement('canvas'); this.cv.className = 'facestill'; this.ctx = this.cv.getContext('2d'); this.vis = false; this.faceC = null;
      const f = document.createElement('iframe'); f.className = 'facesrc'; f.title = ''; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.dataset.src = 'visor/face-src.html?order=' + (cfg.order || 'ready'); this.src = f;
      this.im = new Image(); this.im.decoding = 'async'; this.im.onload = () => { this.ok = true; }; this.im.src = ASSETS.img[cfg.img || el.dataset.asset];
      el.textContent = ''; el.append(this.cv, f);
      new IntersectionObserver((es) => { this.vis = es[0].isIntersecting; if (this.vis) { askFaceMap(); stillLoop(); } }, { rootMargin: '10% 10%' }).observe(el);
    }
    draw() {
      const cv = this.cv, cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch || !this.ok) return;
      const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(cw * d), H = Math.round(ch * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      // optional crop (0..1 of the picture), then cover-fit; the display is placed in whole-picture units
      const im = this.im, c = this.cfg.crop || [0, 0, 1, 1], sx = c[0] * im.width, sy = c[1] * im.height, sw = (c[2] - c[0]) * im.width, sh = (c[3] - c[1]) * im.height;
      const s = Math.max(W / sw, H / sh), dx = (W - sw * s) / 2, dy = (H - sh * s) / 2, w = im.width * s, h = im.height * s, ox = dx - sx * s, oy = dy - sy * s;
      this.ctx.drawImage(im, sx, sy, sw, sh, dx, dy, sw * s, sh * s);
      const m = this.cfg.map, e = faceMap && (m[0] === 'stills' ? faceMap.stills && faceMap.stills[m[1]] : faceMap[m[0]] && { frame: faceMap[m[0]].frames[m[1]], screen: faceMap[m[0]].screen[m[1]] });
      this.faceC = e ? paintFace(this.ctx, this.src, e.frame, e.screen, ox, oy, w, h, !!this.cfg.blackout) : null;
    }
    faceAt() { return faceAt(this.cv, this.faceC); }
  }
  ASSETS.img.A2 = ASSETS.img.A2 || 'img/atlas/b/0118.webp';
  $$('[data-asset]').forEach((el) => { const fc = ASSETS.face[el.dataset.asset]; if (fc && el.tagName !== 'CANVAS') stills.push(new FaceStill(el, fc)); });

  /* ---- mosaic reveal of one large image ---- */
  const mos = (() => {
    const cv = $('#mosaic'); if (!cv) return function () {}; const ctx = cv.getContext('2d'); let im = null, last = -1, order = null, cols = 0, rows = 0;
    if (ASSETS.mosaic) { const i = new Image(); i.onload = () => { im = i; last = -1; }; i.src = ASSETS.mosaic; }
    const build = (W, H) => { cols = Math.ceil(W / (W / 26)); rows = Math.ceil(H / (W / 26 * .55)); order = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const d = Math.hypot((c + .5) / cols - .5, ((r + .5) / rows - .5) * .7) * 1.5; order.push(clamp(d * .8 + rnd() * .35, 0, .98)); } };
    return (p) => {
      const d = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1920 / (cv.clientWidth || 1))), W = cv.clientWidth * d | 0, H = cv.clientHeight * d | 0;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; build(W, H); last = -1; }
      if (Math.abs(p - last) < .002) return; last = p;
      ctx.fillStyle = '#141415'; ctx.fillRect(0, 0, W, H);
      const cw = W / cols, ch = H / rows;
      if (im && p >= .93) { const s = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); return; }
      for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
        const a = clamp((p * 1.25 - order[k]) * 6); if (a <= 0) continue; ctx.globalAlpha = a;
        if (im) { const s = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (c * cw - (W - im.width * s) / 2) / s, (r * ch - (H - im.height * s) / 2) / s, (cw + 1) / s, (ch + 1) / s, c * cw, r * ch, cw + 1, ch + 1); }
        else { const v = 34 + ((c * 13 + r * 29) % 5) * 5 + (1 - Math.hypot((c + .5) / cols - .5, (r + .5) / rows - .5) * 1.6) * 34; ctx.fillStyle = `rgb(${v | 0},${v + 6 | 0},${v + 18 | 0})`; ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1); }
      }
      ctx.globalAlpha = 1; if (!im) label(ctx, W, H, 'Asset J · 3840×2160 · the hospital, dark, cut open, routes lit · revealed tile by tile', '#8b8c90');
    };
  })();

  /* ---- scroll: one eased value per pinned scene ---- */
  const prog = (el) => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span) : 0; };
  const scenes = [
    { el: $('#story'), v: 0, run(p) { const st = $('#strip'), w = st.scrollWidth, end = innerWidth - w - innerWidth * .08; st.style.transform = `translate3d(${lerp(innerWidth * .78, end, ss(0, .86, p))}px,-50%,0)`; $('#closing').classList.toggle('on', p > .8); } },
    { el: $('#seqB'), v: 0, run(p) { seqs.B.draw(clamp(p / .84)); const t = ss(.86, 1, p), f = $('#seqB .frame'); f.style.clipPath = `inset(${t * 22}% ${t * 52}% ${t * 22}% ${t * 4}%)`; f.style.transform = `scale(${1 - t * .12})`; } },
    { el: $('#seqE'), v: 0, n: 0, mode: '', run(p) { const m = p < .22 ? 'assembly' : p < .58 ? 'xray' : 'explode', f = $('#seqE iframe'); if (m !== this.mode) { this.mode = m; $$('#seqE .modes span').forEach((e) => e.classList.toggle('on', e.dataset.m === m)); this.n = 0; } if (f && f.contentWindow && f.src && this.n++ % 20 === 0) f.contentWindow.postMessage({ jindoMode: m }, '*'); } },
    { el: $('#seqG'), v: 0, run(p) { seqs.G.draw(p); const d = ss(.1, .9, p) * innerHeight * .035; $('#seqG .eyebrow').style.opacity = 1 - ss(.05, .3, p); $('#seqG .big.a').style.transform = `translate3d(0,${-d}px,0)`; $('#seqG .big.b').style.transform = `translate3d(0,${d}px,0)`; } },
    { el: $('#cloud .mos') || $('#cloud .plan'), v: 0, run(p) { mos(p); } },
    { el: $('#seqK'), v: 0, run(p) { seqs.K.draw(.34 + .66 * clamp(p / .86)); $('#kcopy').classList.toggle('on', p > .8); } }
  ].filter((s) => s.el);  // merged page: no Atlas hero/story
  const nav = $('.nav'), darkZones = () => [...$$('.dark, #seqG')].some((e) => { const r = e.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; });
  const inPin = (id) => { if (!$(id)) return false; const r = $(id).getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; };
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(100, Math.max(1, (now || performance.now()) - last)); last = now || performance.now(); const k = 1 - Math.exp(-dt / 130);
    scenes.forEach((s) => { const r = s.el.getBoundingClientRect(), t = prog(s.el); if (r.bottom < -innerHeight || r.top > innerHeight * 2) { if (s.v !== t) { s.v = t; s.run(t); } return; } s.v = (reduce || Math.abs(t - s.v) > .25) ? t : lerp(s.v, t, k); if (Math.abs(s.v - t) < .0003) s.v = t; s.run(s.v); });
    let dark = darkZones(); if (inPin('#seqE')) dark = false; const kS = scenes.find((s) => s.el.id === 'seqK'); if (kS && inPin('#seqK')) dark = kS.v < .45;
    nav.classList.toggle('on-dark', dark);
    requestAnimationFrame(tick);
  };
  scenes.forEach((s) => { s.v = prog(s.el); s.run(s.v); }); requestAnimationFrame(tick);

  /* ---- carousels ---- */
  $$('[data-car]').forEach((c) => {
    const tr = $('.car-track', c), dot = $('.dots i', c), step = () => ($('.card', tr).offsetWidth + 6);
    $('[data-prev]', c).onclick = () => tr.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' });
    $('[data-next]', c).onclick = () => tr.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' });
    tr.addEventListener('scroll', () => { const m = tr.scrollWidth - tr.clientWidth; dot.style.transform = `translateX(${m > 0 ? tr.scrollLeft / m * 96 : 0}px)`; }, { passive: true });
  });

  /* ---- live display cards: Jindo's own screen, running in a frame; eyes follow the pointer ---- */
  const faces = $$('.slot.face');
  const fio = new IntersectionObserver((es) => es.forEach((e) => { const el = e.target; const f = $('iframe', el);
    if (e.isIntersecting && !f && !el.closest('.drawer:not(.open)')) { const n = document.createElement('iframe'); n.title = 'Jindo display: ' + el.dataset.face; n.tabIndex = -1; n.src = 'visor/shift.html#' + el.dataset.face; el.appendChild(n); }
    else if (!e.isIntersecting && f) el.removeChild(f); }), { rootMargin: '60% 20%' });
  faces.forEach((el) => fio.observe(el));

  /* ---- live embeds load only when they are near the screen ---- */
  const lio = new IntersectionObserver((es) => es.forEach((e) => { const f = e.target; if (e.isIntersecting && !f.src) { f.addEventListener('load', () => { [300, 1500, 4000].forEach((d) => setTimeout(() => { const m = document.querySelector('#seqE .modes .on'); if (m && f.closest('#seqE')) f.contentWindow.postMessage({ jindoMode: m.dataset.m }, '*'); }, d)); }); f.src = f.dataset.src; } }), { rootMargin: '120% 0px' });
  $$('iframe.live').forEach((f) => lio.observe(f));
  $$('iframe.facesrc').forEach((f) => lio.observe(f));

  /* ---- hero display states: auto cycle, or pick one ---- */
  const hf = $('.heroface'), moods = $$('.moods button');
  const markMood = (f) => moods.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
  window.addEventListener('message', (e) => { if (hf && e.source === hf.contentWindow && e.data && e.data.jindoFace) markMood(e.data.jindoFace); });
  moods.forEach((b) => b.addEventListener('click', () => { markMood(b.dataset.f); if (hf) hf.contentWindow.postMessage({ jindoFaceGo: b.dataset.f }, '*'); }));

  /* ---- every face looks toward the pointer, and smiles when the pointer comes close ---- */
  const gazeTargets = [];
  faces.forEach((el) => gazeTargets.push({ src: () => $('iframe', el), at: () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .55, r.width * .45]; } }));
  Object.values(seqs).forEach((q) => { if (q.cfg && q.cfg.face) gazeTargets.push({ src: () => q.src, at: () => q.faceAt() }); });
  stills.forEach((q) => gazeTargets.push({ src: () => q.src, at: () => q.faceAt() }));
  if (hf) gazeTargets.push({ src: () => hf, at: () => { const r = hf.getBoundingClientRect(), s = Math.max(r.width / 960, r.height / 540); return r.bottom < 0 ? null : [r.left + (r.width - 960 * s) / 2 + 521.5 * s, r.top + (r.height - 540 * s) / 2 + 384.5 * s, 330 * s]; } });
  const viewer = $('#seqE iframe.live');
  let ptr = null, gq = false;
  const sendGaze = () => {
    gq = false; if (!ptr) return; const [px, py] = ptr;
    for (const t of gazeTargets) {
      const f = t.src(); if (!f || !f.contentWindow || !(f.src || '').length) continue; const at = t.at(); if (!at) continue;
      const dx = px - at[0], dy = py - at[1], R = Math.max(120, at[2] * .8);
      f.contentWindow.postMessage({ jindoGaze: 1, x: clamp(dx / innerWidth * 2, -1, 1), y: clamp(dy / innerHeight * 2, -1, 1), near: clamp((1 - Math.hypot(dx, dy) / R) * 1.6) }, '*');
    }
    if (viewer && viewer.contentWindow && viewer.src) { const r = viewer.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) viewer.contentWindow.postMessage({ jindoPointer: [px - r.left, py - r.top] }, '*'); }
  };
  const queueGaze = () => { if (!gq) { gq = true; requestAnimationFrame(sendGaze); } };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr = [e.clientX, e.clientY]; queueGaze(); }, { passive: true });
  addEventListener('scroll', () => { if (ptr) queueGaze(); }, { passive: true });
  document.addEventListener('pointerleave', () => { ptr = null; gazeTargets.forEach((t) => { const f = t.src(); if (f && f.contentWindow && f.src) f.contentWindow.postMessage({ jindoGaze: 1, x: 0, y: 0, near: 0 }, '*'); }); });

  /* ---- drawers ---- */
  // drawers live inside <main>; making <main> inert would also freeze them, so move them out first
  const dwHost = $('.atlas--drawers'); if (dwHost && dwHost.closest('main')) document.body.appendChild(dwHost);
  let trigger = null; const page = [$('main'), $('.nav'), $('#film'), $('#mission'), $('#contact')].filter(Boolean);
  const close = (fromPop) => { const o = $('.drawer.open'); if (!o) return; if (fromPop !== true && history.state && history.state.dr) { history.back(); return; } o.classList.remove('open'); document.documentElement.style.overflow = ''; page.forEach((e) => e.inert = false); if (trigger) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus({ preventScroll: true }); trigger = null; } };
  $$('[data-open]').forEach((b) => { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const d = $('#' + b.dataset.open); setTimeout(() => $$('.slot.face', d).forEach((el) => { fio.unobserve(el); fio.observe(el); }), 60); trigger = b; b.setAttribute('aria-expanded', 'true'); d.classList.add('open'); if (!(history.state && history.state.dr)) history.pushState(Object.assign({}, history.state, { dr: d.id }), '', location.href); document.documentElement.style.overflow = 'hidden'; page.forEach((e) => e.inert = true); $('.x', d).focus({ preventScroll: true }); }; });
  $$('[data-close]').forEach((b) => b.onclick = close); addEventListener('keydown', (e) => e.key === 'Escape' && close());
  addEventListener('popstate', () => { if ($('.drawer.open') && !(history.state && history.state.dr)) close(true); });
  // Esc also works while focus is inside a viewer frame (same origin)
  document.addEventListener('load', (e) => { const f = e.target; if (f.tagName !== 'IFRAME' || !f.closest('.drawer')) return; try { f.contentWindow.addEventListener('keydown', (k) => k.key === 'Escape' && close()); } catch (_) {} }, true);

  /* ---- Inside: still views; the 3D model loads only when its drawer opens ---- */
  $$('#inside .ins-tabs button').forEach((b) => b.onclick = () => { $$('#inside .ins-tabs button').forEach((o) => o.setAttribute('aria-selected', String(o === b))); const im = $('#inside .ins-fig img'); im.src = 'img/inside-' + b.dataset.v + '.webp'; im.alt = 'JindoBase design model, ' + b.textContent.toLowerCase(); });
  $$('[data-open="d-3d"]').forEach((b) => b.addEventListener('click', () => { const f = $('#d-3d iframe'); if (f && !f.src) { f.addEventListener('load', () => [400, 1500, 3500].forEach((d) => setTimeout(() => f.contentWindow && f.contentWindow.postMessage({ jindoMode: 'explode' }, '*'), d)), { once: true }); f.src = f.dataset.src; } }));
  $$('.simx .hs').forEach((h) => h.addEventListener('click', () => { const on = !h.classList.contains('on'); $$('.simx .hs').forEach((o) => o.classList.remove('on')); h.classList.toggle('on', on); }));
  ['xray', 'assembly'].forEach((v) => { const i = new Image(); setTimeout(() => { i.src = 'img/inside-' + v + '.webp'; }, 8000); });

  /* ---- one accordion item open at a time ---- */
  $$('.acc').forEach((a) => $$('details', a).forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('details', a).forEach((o) => o !== d && (o.open = false)); })));

  /* ---- in-page links ---- */
  $$('.atlas a[href^="#"]').forEach((a) => a.onclick = (e) => {
    const id = a.getAttribute('href'), t = $(id); if (!t) return; e.preventDefault();
    let top = t.getBoundingClientRect().top + scrollY;
    if (t.closest('#strip')) { const st = $('#story'); top = st.offsetTop + (st.offsetHeight - innerHeight) * .88; } // the film sits at the end of the strip's travel
    scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); history.pushState(null, '', id);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  });
})();
