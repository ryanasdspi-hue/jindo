/* Jindo site engine. No libraries. Everything scroll-driven is eased toward the real scroll position each frame. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const upright = () => innerHeight > innerWidth * 1.15;

  /* ---- small drawings in the cards ---- */
  const ASSETS = { I1: 'img/atlas/ui/i1.svg?v=3', I2: 'img/atlas/ui/i2.svg?v=3', I3: 'img/atlas/ui/i3.svg?v=3', I4: 'img/atlas/ui/i4.svg?v=3' };
  $$('[data-asset]').forEach((el) => { const src = ASSETS[el.dataset.asset]; if (!src) return; const m = document.createElement('img'); m.loading = 'lazy'; m.src = src; m.alt = ''; el.textContent = ''; el.appendChild(m); });

  /* ---- reveal on enter ---- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rv').forEach((el) => io.observe(el));

  /* ---- the turning robot: a picture sequence on a canvas (js/reel.js) ---- */
  const turn = (() => {
    const cv = $('canvas[data-seq="B"]'); if (!cv) return { draw() {} };
    const ctx = cv.getContext('2d'), reel = JindoReel.open('robot'), n = reel.clip.count; let i = 0, shown = null;
    const paint = () => {
      const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return;
      const d = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1920 / cw)), W = cw * d | 0, H = ch * d | 0;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; shown = null; }
      const b = reel.best(i); if (!b || b[0] === shown) return; shown = b[0];
      const tall = H > W, s = tall ? W * 1.06 / b[0].width : Math.max(W / b[0].width, H / b[0].height), w = b[0].width * s, h = b[0].height * s;      // upright screens show the whole robot
      ctx.imageSmoothingQuality = 'high'; if (tall) { ctx.fillStyle = '#E3E3E1'; ctx.fillRect(0, 0, W, H); } ctx.drawImage(b[0], (W - w) / 2, (H - h) * (tall ? .42 : .5), w, h);
      window.__turn = { want: i, shown: b[1], kind: b[2] };
    };
    reel.on(paint);
    addEventListener('jindo:chapter', (e) => { if (e.detail === 'robot') { shown = null; reel.wake(); reel.rest(); paint(); } else reel.sleep(); });
    addEventListener('jindo:next', (e) => { if (e.detail === 'robot') reel.warm(); });
    return { draw(p) { const j = Math.round(p * (n - 1)); if (j !== i) { reel.want(j, j > i ? 1 : -1); i = j; } paint(); } };
  })();

  /* ---- scroll: one eased value per pinned scene ---- */
  const prog = (el) => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span) : 0; };
  // one short line for each thing the robot does
  const lines = $$('#seqB [data-at]').map((e) => [e, ...e.dataset.at.split(',').map(Number)]);
  const say = (p) => lines.forEach(([e, a, b]) => e.classList.toggle('on', p >= a && p < b));
  const scenes = [
    { el: $('#seqB'), v: 0, run(p) { turn.draw(clamp(p / .96)); say(p); } },
  ].filter((s) => s.el);
  const nav = $('.nav'), darkZones = () => [...$$('.dark')].some((e) => { const r = e.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; });
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(100, Math.max(1, (now || performance.now()) - last)); last = now || performance.now(); const k = 1 - Math.exp(-dt / 130);
    scenes.forEach((s) => { const r = s.el.getBoundingClientRect(), t = prog(s.el); if (r.bottom < -innerHeight || r.top > innerHeight * 2) { if (s.v !== t) { s.v = t; s.run(t); } return; } s.v = (reduce || Math.abs(t - s.v) > .25) ? t : lerp(s.v, t, k); if (Math.abs(s.v - t) < .0003) s.v = t; s.run(s.v); });
    let dark = darkZones();
    nav.classList.toggle('on-dark', dark);
    requestAnimationFrame(tick);
  };
  scenes.forEach((s) => { s.v = prog(s.el); s.run(s.v); }); requestAnimationFrame(tick);

  /* ---- carousels ---- */
  $$('[data-car]').forEach((c) => {
    const tr = $('.car-track', c), dot = $('.dots i', c), step = () => ($('.card', tr).offsetWidth + 6);
    $('[data-prev]', c).onclick = () => tr.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' });
    $('[data-next]', c).onclick = () => tr.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' });
    const fits = () => { $('.car-nav', c).style.visibility = tr.scrollWidth - tr.clientWidth > 2 ? '' : 'hidden'; }; new ResizeObserver(fits).observe(tr);   // all cards already on screen: no Previous/Next
    tr.addEventListener('scroll', () => { const m = tr.scrollWidth - tr.clientWidth; dot.style.transform = `translateX(${m > 0 ? tr.scrollLeft / m * 96 : 0}px)`; }, { passive: true });
  });

  /* ---- Three examples; sample charge changes only the battery bars. ---- */
  const faces = $$('.slot.face');
  const battery = $('#sample-battery');
  function updateSample() {
    const value = battery.valueAsNumber;
    $('#sample-level').value = value + '%';
    battery.setAttribute('aria-valuetext', value + '%');
    const f = $('[data-face="charging"] iframe');
    if (f?.contentWindow) f.contentWindow.postMessage({ jindoBattery: value }, location.origin === 'null' ? '*' : location.origin);
  }
  if (battery) battery.addEventListener('input', updateSample);
  const fio = new IntersectionObserver((es) => es.forEach((e) => {
    const el = e.target, f = $('iframe', el);
    if (e.isIntersecting && !f && !el.closest('.drawer:not(.open)')) {
      const n = document.createElement('iframe');
      n.title = 'Jindo display, ' + el.dataset.face;
      n.tabIndex = -1;
      const params = new URLSearchParams({ v: '3' });
      if (el.dataset.face === 'smile') params.set('waiting', '1');
      if (el.dataset.face === 'charging' && battery) {
        params.set('battery', battery.value);
        n.addEventListener('load', updateSample);
      }
      n.src = 'visor/shift.html?' + params + '#' + el.dataset.face;
      el.appendChild(n);
    } else if (!e.isIntersecting && f) f.remove();
  }), { rootMargin: '60% 20%' });
  faces.forEach((el) => fio.observe(el));

  /* ---- live embeds load only when they are near the screen ---- */
  const lio = new IntersectionObserver((es) => es.forEach((e) => { const f = e.target; if (e.isIntersecting && !f.src && f.isConnected) JindoLoad.frame(f, (w) => !!w.document.querySelector('#hero')); }), { rootMargin: '120% 0px' });
  $$('iframe.live').forEach((f) => lio.observe(f));

  // on narrow screens the planner says how tall it is
  addEventListener('message', (e) => { const h = e.data && e.data.jindoHeight, b = $('#cloud .plan'), f = $('iframe', b); if (h === undefined || !f || e.source !== f.contentWindow) return; b.style.height = h > 300 && h < 3000 ? h + 'px' : ''; });

  /* ---- drawers ---- */
  // drawers live inside <main>; making <main> inert would also freeze them, so move them out first
  const dwHost = $('.atlas--drawers'); if (dwHost && dwHost.closest('main')) document.body.appendChild(dwHost);
  let trigger = null; const page = [$('main'), $('.nav'), $('#film'), $('#mission'), $('#contact')].filter(Boolean);
  // closing hides the overlay at once and then steps back in the history; the page stays where it was
  let keepY = 0;
  const close = (fromPop) => { const o = $('.drawer.open'); if (!o) return; o.classList.remove('open'); const back = fromPop !== true && history.state && history.state.dr; document.documentElement.style.overflow = ''; page.forEach((e) => e.inert = false); if (trigger) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus({ preventScroll: true }); trigger = null; }
    const stay = () => { if (Math.abs(scrollY - keepY) > 1) scrollTo({ top: keepY, behavior: 'instant' }); };
    stay(); if (back) { addEventListener('popstate', () => { stay(); requestAnimationFrame(() => { stay(); history.scrollRestoration = 'auto'; }); }, { once: true }); history.back(); } else history.scrollRestoration = 'auto'; };
  $$('[data-open]').forEach((b) => { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const d = $('#' + b.dataset.open); setTimeout(() => $$('.slot.face', d).forEach((el) => { fio.unobserve(el); fio.observe(el); }), 60); trigger = b; keepY = scrollY; b.setAttribute('aria-expanded', 'true'); d.classList.add('open'); history.scrollRestoration = 'manual'; if (!(history.state && history.state.dr)) history.pushState(Object.assign({}, history.state, { dr: d.id }), '', location.href); document.documentElement.style.overflow = 'hidden'; page.forEach((e) => e.inert = true); $('.x', d).focus({ preventScroll: true }); }; });
  $$('[data-close]').forEach((b) => b.onclick = close); addEventListener('keydown', (e) => e.key === 'Escape' && close());
  addEventListener('popstate', () => { if ($('.drawer.open') && !(history.state && history.state.dr)) close(true); });
  // Esc also works while focus is inside a viewer frame (same origin)
  document.addEventListener('load', (e) => { const f = e.target; if (f.tagName !== 'IFRAME' || !f.closest('.drawer')) return; try { f.contentWindow.addEventListener('keydown', (k) => k.key === 'Escape' && close()); } catch (_) {} }, true);

  /* ---- Inside: still views; the 3D model loads only when its drawer opens ---- */
  $$('#inside .ins-tabs button').forEach((b) => b.onclick = () => { $$('#inside .ins-tabs button').forEach((o) => o.setAttribute('aria-selected', String(o === b))); const im = $('#inside .ins-fig img'); im.src = 'img/inside-' + b.dataset.v + '.webp'; im.alt = 'JindoBase design model, ' + b.textContent.toLowerCase(); });
  // the viewer opens in the view that is chosen on the page
  $$('[data-open="d-3d"]').forEach((b) => b.addEventListener('click', () => {
    const v = b.closest('#inside') ? $('#inside [aria-selected="true"]').dataset.v : 'assembly', f = $('#d-3d iframe'), show = (w) => w && w.postMessage({ jindoMode: v }, '*');
    if (f.src) return show(f.contentWindow);
    const n = f.cloneNode(); n.src = f.dataset.src; n.style.backgroundImage = `url(img/inside-${v}.webp)`;      // a new frame, so that it adds no step to the history
    n.addEventListener('load', () => [400, 1500, 3500].forEach((d) => setTimeout(() => show(n.contentWindow), d)), { once: true }); f.replaceWith(n);
  }));
  $$('.simx .hs').forEach((h) => h.addEventListener('click', () => { const on = !h.classList.contains('on'); $$('.simx .hs').forEach((o) => o.classList.remove('on')); h.classList.toggle('on', on); }));
  addEventListener('jindo:next', (e) => { if (e.detail === 'cloud') ['xray', 'assembly'].forEach((v) => { new Image().src = 'img/inside-' + v + '.webp'; }); });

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
