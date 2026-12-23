/* Jindo site. Scroll film engine + section behaviour. Requires gsap + ScrollTrigger. */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const T0 = 4, FILM = 47;    // the scroll film runs from second 4 to second 47; the page's own opening (js/opening.js) comes before it
  const SCROLL_SCREENS = 6.9; // viewports of scroll for the whole film

  /* Labels pinned to points inside the picture. `a` is a name in JINDO_CLIPS.film.track: one position per film frame, null where
     the point can't be seen. `mid` centres the label on its point, `above` puts it on top of the point, `down` that share of the picture below it. Labels and lines are always placed for the frame that is on the canvas, never for the scroll
     position, so they can't end up on another picture. */
  const HUD = [
    { a: 'robot', t: [5.2, 8.4], text: 'JindoBase · Design model', mid: 1, down: .052 },
    { a: 'post', t: [9.4, 12.1], text: 'Lift post · 1 of 2', dx: 22, dy: -30 },
    { a: 'screen', t: [14.4, 19.2], card: ['Request · Ward 4B', 'Bed transfer to Imaging', 'Waiting for a lift'], dx: 20, dy: -76 },
    { a: 'liftA', t: [28.6, 45.4], text: 'Lift A · Two beds waiting', short: 'Lift A · Busy', cls: 'hud--warn', mid: 1, above: 1 },
    { a: 'liftB', t: [29.6, 45.4], text: 'Lift B · Booked', cls: 'hud--ok', mid: 1, above: 1 },
    { a: 'zone', t: [38, 45.4], text: 'Robot · Stop zone', cls: 'hud--ok', mid: 0 },
  ];

  const stage = $('.film__stage'), frame = $('#frame'), canvas = $('#reel'), ctx = canvas.getContext('2d');
  const hudBox = $('#hud'), routesSvg = $('#routes'), rail = $('#rail'), railMark = $('.rail__mark');
  const railItems = $$('.rail li');
  const state = { t: T0 };
  const man = window.JINDO_CLIPS.film;
  let filmST = null;

  /* ---------- frames ---------- */
  // js/reel.js always has a picture for every moment of the film: a tiny one at once, a light one soon after, then the sharp one.
  const reel = JindoReel.open('film').on(() => draw());
  // Film second -> frame. Not a straight line: the film rests on some shots while their text is read.
  const want = () => { const m = man.time; let i = 1; while (i < m.length - 1 && state.t > m[i][0]) i++; const [a, x] = m[i - 1], [b, y] = m[i]; return Math.round(x + (y - x) * Math.min(1, Math.max(0, (state.t - a) / (b - a)))); };
  let first = null, drawnIm = null, shown = -1, asked = -1;
  function draw() {
    const w = want();
    if (w !== asked) { reel.want(w, w >= asked ? 1 : -1); asked = w; }
    let b = reel.best(w);
    if (first && w < 3 && (!b || b[2] !== 'sharp')) b = [first, 0, 'sharp'];
    if (b && b[0] !== drawnIm) { drawnIm = b[0]; shown = b[1]; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(b[0], 0, 0, canvas.width, canvas.height); window.__film = { want: w, shown, kind: b[2] }; track(); }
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
  let focus = .5, focusY = .5;         // which part of a picture stays in view when it is cropped: the lifts and the bed on phones, the robot under the bed
  function aim() {
    const plan = shown >= man.track.floor.from, narrow = frame.offsetWidth / frame.offsetHeight < 1.5, k = plan ? 0 : Math.max(0, Math.min(1, (shown - 222) / 12));      // k: the camera comes round to the front of the robot
    const f = !narrow ? .5 : plan ? .115 : shown < 58 ? .8 : lerp(.5, .82, k), y = plan ? .35 : shown > 100 && shown < 156 ? .85 : lerp(.5, 1, k);
    if (f !== focus || y !== focusY) { focus = f; focusY = y; canvas.style.objectPosition = `${f * 100}% ${y * 100}%`; }
  }
  function fit() {                     // object-fit: cover, as the canvas is shown
    const w = frame.offsetWidth, h = frame.offsetHeight, s = Math.max(w / man.width, h / man.height);
    return { s, ox: (w - man.width * s) * focus, oy: (h - man.height * s) * focusY };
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
    for (const [k, cls] of [['zone', 'r-zone'], ['rej', 'r-rej'], ['sel', 'r-sel']]) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('class', cls); p.style.opacity = 0; routesSvg.appendChild(p); lines[k] = p;
    }
  }
  const lines = {};
  const along = (l, u) => { const i = Math.min(l.length - 1, Math.max(0, u)), a = Math.floor(i), b = Math.min(l.length - 1, a + 1); return [lerp(l[a][0], l[b][0], i - a), lerp(l[a][1], l[b][1], i - a)]; };
  const part = (l, a, b) => { const o = []; for (let u = a; u < b; u += 1) o.push(along(l, u)); o.push(along(l, b)); return o; };
  function track() {
    if (shown < 0) return;
    aim();
    const t = state.t, m = fit(), T = man.track, fw = frame.offsetWidth, fh = frame.offsetHeight;
    // the routes are drawn on the floor of the plan view: floor.h holds, for each frame, how that floor lies in the picture
    const fl = T.floor, k = shown - fl.from, h = fl.h[k], cur = {};
    if (h) {
      const on = (p) => { const w = h[6] * p[0] + h[7] * p[1] + 1; return [(h[0] * p[0] + h[1] * p[1] + h[2]) / w, (h[3] * p[0] + h[4] * p[1] + h[5]) / w]; };
      const path = (l) => l.map(n => px(m, on(n)).map(v => v.toFixed(1)).join(' ')).join('L');
      const go = fl.go[k], end = fl.sel.length - 1, a = fl.across;
      const drawn = go + (end - go) * Math.min(1, Math.max(0, (t - 28.4) / 3));      // the booked route, from the bed to the lift door
      lines.sel.setAttribute('d', 'M' + path(part(fl.sel, go, Math.max(go + .1, drawn)))); lines.rej.setAttribute('d', 'M' + path(fl.rej));
      const p = along(fl.sel, go + .6), q = along(fl.sel, Math.min(end, go + 9)), off = (c, s) => [c[0] + a[0] * s, c[1] + a[1] * s];
      lines.zone.setAttribute('d', 'M' + path([off(p, -.62), off(q, -1), off(q, 1), off(p, .62)]) + 'Z');
      cur.zone = on(off(along(fl.sel, go + 4), 1.1));
    }
    const out = fade(t, 27, 45.6);
    lines.sel.style.opacity = h && t > 28.4 ? out : 0;
    lines.rej.style.opacity = h ? fade(t, 30.4, 45.6) : 0;
    lines.zone.style.opacity = h ? fade(t, 37.6, 45.6) : 0;
    const small = fw < 1080; let taken = 0;                         // right edge of the label over lift A
    HUD.forEach(l => {
      if (l.short && l.small !== small) { l.small = small; l.el.textContent = small ? l.short : l.text; l.w = 0; }
      const o = fade(t, l.t[0], l.t[1]), n = o > 0 && (cur[l.a] || (T[l.a] || [])[shown]);
      if (!n) { if (l.on !== false) { l.el.style.opacity = 0; l.on = false; } return; }
      if (!l.w) l.w = l.el.offsetWidth;
      const p = px(m, n), lh = l.el.offsetHeight, over = l.card ? fh * .3 : 4;                       // the request card belongs to a monitor just above the picture
      const off = p[0] < -4 || p[0] > fw + 4 || p[1] < -over || p[1] > fh + 4;                       // the point is cropped out of this layout
      l.el.style.opacity = off ? 0 : o;
      let x = Math.max(8, Math.min(p[0] + (l.dx || 0) - (l.mid ? l.w / 2 : 0), fw - l.w - 8));       // keep the label inside the picture
      if (l.a === 'liftA' && !off) taken = x + l.w;
      if (l.a === 'liftB' && taken) x = Math.max(x, taken + 6);
      const beside = l.a === 'zone' && x < p[0] - 6 ? 40 : 0;    // no room beside it (phones): below it
      const y = Math.max(8, Math.min(p[1] + (l.dy || 0) + beside + (l.down || 0) * man.height * m.s - (l.above ? lh : 0), fh - lh - 8));
      l.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; l.on = true;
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
  function buildFilm({ mobile, low, side }) {
    // vw/vh units on both ends of every tween, so a resize needs no re-measuring
    const full = { left: '0vw', top: '0vh', width: '100vw', height: '100vh' };
    const A = side ? { left: '4vw', top: '23vh', width: '50vw', height: '68vh' } : mobile ? { left: '6vw', top: '11vh', width: '88vw', height: '40vh' }
            : { left: '17.4vw', top: low ? '15vh' : '14.2vh', width: '76.6vw', height: low ? '48vh' : '58.5vh' };
    const B = side ? A : mobile ? { top: '34vh', height: '48vh' } : low ? { top: '29.5vh', height: '66vh' } : { top: '27.5vh', height: '67vh' };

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
    if (mobile && !side) tl.to(frame, { height: '58vh', duration: .8, ease: 'power2.inOut' }, at(19.3));      // the grip has no list under it: a taller picture instead
    tl.to(frame, { ...B, duration: 1.2, ease: 'power2.inOut' }, at(26.3));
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
  addEventListener('jindoSecond', e => { if (filmST) scrollTo(0, filmST.start + (filmST.end - filmST.start) * (e.detail - T0) / (FILM - T0)); });      // links from other chapters into the film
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

  // A resized window or a turned phone changes the length of the film in pixels: stay at the same moment of it.
  function keepPlace() {
    let p = 0, size = innerWidth + 'x' + innerHeight;
    addEventListener('scroll', () => { if (size === innerWidth + 'x' + innerHeight && filmST) p = scrollY > filmST.end ? 0 : filmST.progress; }, { passive: true });
    ScrollTrigger.addEventListener('refresh', () => {
      const now = innerWidth + 'x' + innerHeight; if (now === size) return; size = now;
      if (p > 0 && filmST && JindoLoad.chapter === 'story') scrollTo(0, filmST.start + p * (filmST.end - filmST.start));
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
    mm.add({ side: '(max-width: 960px) and (max-height: 500px)', mobile: '(max-width: 860px)', low: '(min-width: 860.01px) and (max-height: 820px)', desktop: '(min-width: 860.01px)' }, c => { buildFilm(c.conditions); });
    keepPlace();
    buildViews();
    const nav = $('#nav');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => nav.classList.toggle('is-away', s.direction > 0 && filmST && filmST.progress >= 1) });
    buildReveals();
    tick();
    addEventListener('resize', () => { HUD.forEach(h => { h.w = 0; }); requestAnimationFrame(track); });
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
      setTimeout(() => reel.rest(), 1500);
    };
    addEventListener('jindo:lamps', begin, { once: true });
    addEventListener('scroll', () => { if (scrollY > innerHeight * 0.08) begin(); }, { passive: true });
    addEventListener('jindo:chapter', (e) => { if (e.detail !== 'story') return reel.sleep(); if (begun) { drawnIm = null; reel.wake(); draw(); } else setTimeout(begin, 6000); });
  }
  boot();
})();
