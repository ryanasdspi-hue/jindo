/* Jindo site. Scroll film engine + section behaviour. Requires gsap + ScrollTrigger. */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const T0 = 4, FILM = 47;    // the scroll film runs from second 4 to second 47; the page's own opening (js/opening.js) comes before it
  const SCROLL_SCREENS = 6.9; // viewports of scroll for the whole film

  /* Labels drawn in the page and pinned to points inside the picture.
     `a` is an anchor name from film/anchors.json, or [polyline, 0..1]. */
  const HUD = [
    { a: 'robot_center', t: [5.2, 8.4], text: 'JindoBase · Design model', dx: 18, dy: -34 },
    { a: 'clamp_center', t: [9.4, 12.1], text: 'Lift post · 1 of 2', dx: 22, dy: -30 },
    { a: 'tablet_center', t: [14.4, 19.2], card: ['Request · Ward 4B', 'Bed transfer to Imaging', 'Waiting for a crew and a lift'], dx: 20, dy: -76 },
    { a: 'beam_far', t: [22.4, 26], text: 'End beam · Contact', cls: 'hud--ok', dx: 20, dy: -30 },
    { a: 'lift_A_door', t: [29, 36.4], text: 'Lift A · Two beds queued', cls: 'hud--warn', dx: 14, dy: -34 },
    { a: 'lift_B_door', t: [30.2, 36.4], text: 'Lift B · Booked', cls: 'hud--ok', dx: 14, dy: -34 },
    { a: ['route_rejected_A', 0.8], t: [38.4, 44.6], text: 'Route 01 · Rejected', cls: 'hud--warn', dx: 12, dy: -30 },
    { a: ['route_rejected_side', 0.75], t: [39.2, 44.6], text: 'Route 02 · Rejected', cls: 'hud--warn', dx: 12, dy: 10 },
    { a: ['route_selected', 0.55], t: [40, 44.6], text: 'Route 03 · Released', cls: 'hud--ok', dx: 14, dy: -30 },
  ];
  const ROUTES = [
    { key: 'route_selected', cls: 'r-sel', draw: [28, 33], hide: 45 },
    { key: 'route_rejected_A', cls: 'r-rej', show: [38, 44.8] },
    { key: 'route_rejected_side', cls: 'r-rej', show: [38.8, 44.8] },
  ];

  const stage = $('.film__stage'), frame = $('#frame'), canvas = $('#reel'), ctx = canvas.getContext('2d');
  const hudBox = $('#hud'), routesSvg = $('#routes'), rail = $('#rail'), railMark = $('.rail__mark');
  const railItems = $$('.rail li');
  const state = { t: T0 };
  const man = window.JINDO_CLIPS.film;
  let anchors = null, filmST = null;

  /* ---------- frames ---------- */
  // js/reel.js always has a picture for every moment of the film: a tiny one at once, a light one soon after, then the sharp one.
  const reel = JindoReel.open('film').on(() => draw());
  const want = () => Math.min(man.count - 1, Math.max(0, Math.round((state.t - T0) * man.fps)));
  let first = null, drawnIm = null, asked = -1;
  function draw() {
    const w = want();
    if (w !== asked) { reel.want(w, w >= asked ? 1 : -1); asked = w; }
    let b = reel.best(w);
    if (first && w < 3 && (!b || b[2] !== 'sharp')) b = [first, 0, 'sharp'];
    if (b && b[0] !== drawnIm) { drawnIm = b[0]; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(b[0], 0, 0, canvas.width, canvas.height); window.__film = { want: w, shown: b[1], kind: b[2] }; }
    tagFor(state.t);
  }

  // Corner tag says honestly what the visitor is looking at: final render, white-model preview, or a gap.
  const TAGS = { beauty: 'Design model · Render', clay: 'Design model · White model', missing: 'Placeholder footage' };
  let tagNow = '';
  function tagFor(t) {
    const seg = man && man.segments && man.segments.find(s => t >= s[0] && t < s[1]) || (man && man.segments && man.segments[man.segments.length - 1]);
    const text = seg ? TAGS[seg[2]] || 'Design model' : (man && man.placeholder ? TAGS.missing : 'Design model');
    if (text !== tagNow) { tagNow = text; $('.film__tag').textContent = text; }
  }

  /* ---------- tracking ---------- */
  const lerp = (a, b, k) => a + (b - a) * k;
  const fade = (t, a, b, e = 0.35) => Math.max(0, Math.min(1, (t - a) / e, (b - t) / e));
  function sample(arr, f) {            // arr[frame] = [x, y, vis]
    const i = Math.min(arr.length - 1, Math.max(0, f)), i0 = Math.floor(i), i1 = Math.min(arr.length - 1, i0 + 1), k = i - i0;
    const v0 = arr[i0][2] ?? 1, v1 = arr[i1][2] ?? 1;
    if (!v0 || !v1) { const a = v0 ? arr[i0] : arr[i1]; return [a[0], a[1], v0 && k < 0.5 || v1 && k >= 0.5 ? 1 : 0]; }   // never slide towards a padded point
    return [lerp(arr[i0][0], arr[i1][0], k), lerp(arr[i0][1], arr[i1][1], k), 1];
  }
  function fit() {                     // object-fit: cover, as the canvas is shown
    const w = frame.offsetWidth, h = frame.offsetHeight, s = Math.max(w / man.width, h / man.height);
    return { s, ox: (w - man.width * s) / 2, oy: (h - man.height * s) / 2 };
  }
  const px = (m, n) => [m.ox + n[0] * man.width * m.s, m.oy + n[1] * man.height * m.s];

  function buildOverlay() {
    HUD.forEach(h => {
      const el = document.createElement('div');
      el.className = 'hud ' + (h.card ? 'hud--card ' : '') + (h.cls || '');
      if (h.card) el.innerHTML = `${h.card[0]}<b>${h.card[1]}</b><small>${h.card[2]}</small>`;
      else el.textContent = h.text;
      hudBox.appendChild(el); h.el = el;
    });
    ROUTES.forEach(r => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('class', r.cls); p.style.opacity = 0;
      routesSvg.appendChild(p); r.el = p;
    });
  }
  function track() {
    if (!anchors) return;
    const t = state.t, f = (t - T0) * anchors.fps, m = fit();
    const fi = Math.min(anchors.count - 1, Math.max(0, Math.round(f)));
    HUD.forEach(h => {
      const o = fade(t, h.t[0], h.t[1]);
      if (o <= 0) { if (h.on) { h.el.style.opacity = 0; h.on = false; } return; }
      let n;
      if (Array.isArray(h.a)) { const line = (anchors.polylines[h.a[0]] || [])[fi] || []; n = line[Math.round((line.length - 1) * h.a[1])]; }
      else if (anchors.anchors[h.a]) n = sample(anchors.anchors[h.a], f);
      if (!n) { h.el.style.opacity = 0; return; }   // this shot has no such point
      const p = px(m, n), fw = frame.offsetWidth, fh = frame.offsetHeight;
      const off = p[0] < -4 || p[0] > fw + 4 || p[1] < -4 || p[1] > fh + 4;   // the point is cropped out of this layout
      h.el.style.opacity = (n[2] === 0 || off ? 0 : o);
      if (!h.w) h.w = h.el.offsetWidth;
      const x = Math.max(8, Math.min(p[0] + h.dx, frame.offsetWidth - h.w - 8));   // keep the label inside the picture
      const y = Math.max(8, Math.min(p[1] + h.dy, fh - h.el.offsetHeight - 8));
      h.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      h.on = true;
    });
    ROUTES.forEach(r => {
      const o = r.draw ? (t >= r.draw[0] && t < r.hide ? Math.min(1, (r.hide - t) / 0.4) : 0) : fade(t, r.show[0], r.show[1]);
      if (o <= 0) { if (r.on) { r.el.style.opacity = 0; r.on = false; } return; }
      let line = (anchors.polylines[r.key] || [])[fi] || [];
      if (line.length < 2) { r.el.style.opacity = 0; return; }
      if (r.draw) line = line.slice(0, Math.max(2, Math.ceil(line.length * Math.min(1, (t - r.draw[0]) / (r.draw[1] - r.draw[0])))));
      r.el.setAttribute('d', 'M' + line.map(n => px(m, n).map(v => v.toFixed(1)).join(' ')).join('L'));
      r.el.style.opacity = o; r.on = true;
    });
  }

  /* ---------- rail + nav ---------- */
  function chrome(inFilm) {
    const t = state.t;
    document.body.classList.toggle('on-film', inFilm && t < 13.1);
    rail.classList.toggle('is-off', !inFilm || t > 45.2);
    const H = rail.offsetHeight;
    railMark.style.transform = `translate3d(0,${((t - T0) / (FILM - T0) * H).toFixed(1)}px,0)`;
    let cur = 0;
    railItems.forEach((li, i) => { if (t >= +li.dataset.at - 0.4) cur = i; });
    railItems.forEach((li, i) => li.classList.toggle('is-on', i === cur));
  }
  function tick() { draw(); track(); chrome(filmST ? filmST.progress < 1 : true); }

  /* ---------- the film timeline ---------- */
  function buildFilm(mobile) {
    // vw/vh units on both ends of every tween, so a resize needs no re-measuring
    const full = { left: '0vw', top: '0vh', width: '100vw', height: '100vh' };
    const A = mobile ? { left: '6vw', top: '11vh', width: '88vw', height: '40vh' }
                     : { left: '17.4vw', top: '14.2vh', width: '76.6vw', height: '58.5vh' };
    const B = mobile ? { top: '47vh', height: '44vh' } : { top: '34vh', height: '60vh' };
    const B2 = mobile ? B : { top: '40vh', height: '54vh' };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.film', pin: stage, start: 'top top', end: () => '+=' + innerHeight * SCROLL_SCREENS,
        scrub: reduce ? true : 0.55, refreshPriority: 1, anticipatePin: 1,
      },
    });
    filmST = tl.scrollTrigger;
    tl.to(state, { t: FILM, duration: FILM - T0, onUpdate: tick }, 0);
    const at = (sec) => sec - T0;      // positions below are written in film seconds

    tl.to('.film__scrim', { opacity: 0, duration: 1.2 }, at(11.6));
    tl.to('.film__paper', { opacity: 1, duration: 0.7 }, at(12.4));
    tl.fromTo(frame, full, { ...A, duration: 1.5, ease: 'power2.inOut', immediateRender: false }, at(12.4));
    tl.to(frame, { ...B, duration: 1.2, ease: 'power2.inOut' }, at(26.3));
    if (!mobile) tl.to(frame, { ...B2, duration: 0.9, ease: 'power2.inOut' }, at(36.6));
    tl.to(frame, { ...full, duration: 1.5, ease: 'power2.in' }, at(45));
    tl.to('.film__wash', { opacity: 1, duration: 1.5 }, at(45.5));

    $$('.ch').forEach(ch => {
      const a = at(+ch.dataset.in), b = at(+ch.dataset.out), kids = [ch.querySelector('.ch__main'), ch.querySelector('.ch__side')];
      tl.set(ch, { autoAlpha: 1 }, a);
      tl.fromTo(kids, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.18, ease: 'power2.out' }, a);
      tl.to(ch, { autoAlpha: 0, y: -14, duration: 0.5, ease: 'power1.in' }, b);
    });
    return tl;
  }

  function seek(sec) {
    if (!filmST) return;
    const y = filmST.start + (filmST.end - filmST.start) * (Math.max(0, sec - T0) / (FILM - T0));
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  // Opened straight from disk (file://) browsers refuse CSS masks, so show the logo file itself
  if (location.protocol === 'file:') $$('.nav__logo, .foot__logo').forEach(e => { e.style.cssText = 'mask:none;-webkit-mask:none;background:url(img/logo.webp) left center/contain no-repeat'; });
  $$('[data-seek]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); seek(+a.dataset.seek); }));

  /* ---------- sections below the film ---------- */
  function buildViews() {
    const tabs = $$('.views__tabs button'), caps = $$('.views__cap > div'), ring = $('.views__ring');
    const media = $$('.views__media figure');
    if (!tabs.length) return;
    let cur = 0, timer = null;
    const go = i => {
      cur = i;
      tabs.forEach((b, j) => b.setAttribute('aria-selected', j === i));
      caps.forEach((c, j) => c.classList.toggle('is-on', j === i));
      media.forEach((m, j) => m.classList.toggle('is-on', j === i));
      gsap.to(ring, { y: tabs[i].offsetTop - tabs[0].offsetTop, duration: reduce ? 0 : 0.7, ease: 'power3.inOut' });
    };
    let auto = !reduce;   // once someone picks a view themselves, stop rotating
    tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; clearInterval(timer); go(i); }));
    const restart = () => { clearInterval(timer); if (auto) timer = setInterval(() => go((cur + 1) % tabs.length), 6000); };
    ScrollTrigger.create({ trigger: '.views__body', start: 'top 70%', end: 'bottom 20%', onToggle: s => s.isActive ? restart() : clearInterval(timer) });
  }
  function buildReveals() {
    if (reduce) return;
    ScrollTrigger.batch('.reveal', {
      start: 'top 88%', once: true, interval: 0.12,
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, overwrite: true }),
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    // Everything that does not need the film data is built first, so a failed fetch never blanks the page
    // and the pinned height exists before the browser restores a scroll position.
    buildOverlay();
    if (reduce) $$('.tile__draw svg').forEach(s => { s.pauseAnimations(); s.setCurrentTime(2); });
    railItems.forEach(li => { li.style.top = (Math.max(0, +li.dataset.at - T0) / (FILM - T0) * 100) + '%'; });
    const mm = gsap.matchMedia();
    mm.add({ mobile: '(max-width: 860px)', desktop: '(min-width: 860.01px)' }, c => { buildFilm(c.conditions.mobile); });
    buildViews();
    const nav = $('#nav');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => nav.classList.toggle('is-away', s.direction > 0 && filmST && filmST.progress >= 1) });
    buildReveals();
    tick();
    addEventListener('resize', () => { HUD.forEach(h => h.w = 0); requestAnimationFrame(track); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => ScrollTrigger.refresh());
    canvas.width = man.width; canvas.height = man.height;
    startFilm();
  }
  // The film is downloaded only while chapter 01 is open, and after the opening has its light; scrolling asks for it at once.
  function startFilm() {
    let begun = false;
    const begin = () => {
      if (begun || JindoLoad.chapter !== 'story') return; begun = true;
      const still = new Image(); still.onload = () => { first = still; draw(); }; still.src = 'film/first.webp';
      reel.wake(); draw();
      const points = location.protocol === 'file:'       // from disk fetch() is refused, so the same data also ships as a script
        ? new Promise((res) => { const s = document.createElement('script'); s.src = 'film/data.js'; s.onload = () => res(window.__JINDO_ANCHORS); s.onerror = () => res(null); document.head.appendChild(s); })
        : JindoLoad.json(man.anchors + '?v=' + man.v);
      points.then((a) => { anchors = a; track(); reel.rest(); }).catch(() => reel.rest());
    };
    addEventListener('jindo:lamps', begin, { once: true });
    addEventListener('scroll', () => { if (scrollY > innerHeight * 0.08) begin(); }, { passive: true });
    addEventListener('jindo:chapter', (e) => { if (e.detail !== 'story') return reel.sleep(); if (begun) { drawnIm = null; reel.wake(); draw(); } else setTimeout(begin, 6000); });
  }
  boot();
})();
