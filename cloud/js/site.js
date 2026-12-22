/* Page motion: intro heartbeat, hero build, headline that follows the live planner,
   the face that watches the pointer, scroll reveals. GSAP + ScrollTrigger. */
(function () {
  gsap.registerPlugin(ScrollTrigger);
  const M = window.JindoMap, q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const params = new URLSearchParams(location.search), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skip = reduce || params.has('nointro');

  /* ---------- headline follows the featured transfer ---------- */
  const lines = qa('#triad .line');
  function setStage(stage, urgent) { lines.forEach((l) => { l.classList.toggle('on', l.dataset.stage === stage); l.classList.toggle('urgent', !!urgent && l.dataset.stage === 'ask'); }); }
  window.addEventListener('jindo:stage', (e) => { if (document.body.classList.contains('ready')) setStage(e.detail.stage, e.detail.urgent); });
  const stDone = q('#stDone'), stBooked = q('#stBooked'), stBlock = q('#stBlock');
  window.addEventListener('jindo:stats', (e) => { stDone.textContent = e.detail.done; stBooked.textContent = e.detail.booked; stBlock.textContent = e.detail.block; });
  q('#askBtn').addEventListener('click', () => M && M.ask());

  /* ---------- intro ---------- */
  const ecg = q('#ecg'), len = ecg.getTotalLength();
  gsap.set(ecg, { strokeDasharray: len, strokeDashoffset: len });
  gsap.set('.hero-copy .mask > span', { yPercent: 110 });
  gsap.set('.fade', { opacity: 0, y: 16 });
  gsap.set('.nav', { yPercent: -100 });
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete() { document.body.classList.add('ready'); } });
  if (!skip) {
    tl.to(ecg, { strokeDashoffset: 0, duration: 1.5, ease: 'power1.inOut' })
      .to('.intro-line', { opacity: 1, duration: 0.5 }, 0.55)
      .to('.intro-line', { opacity: 0, duration: 0.3 }, 1.65)
      .to(ecg, { attr: { d: 'M0 100 H560 l18 0 l14 0 h26 l12 0 l22 0 l24 0 l14 0 h30 l20 0 l22 0 H1440' }, duration: 0.35, ease: 'power2.in' }, 1.7)
      .addLabel('open', 2.05)
      .to('.intro-half.top', { scaleY: 0, duration: 1.0, ease: 'expo.inOut' }, 'open')
      .to('.intro-half.bottom', { scaleY: 0, duration: 1.0, ease: 'expo.inOut' }, 'open')
      .to(ecg, { opacity: 0, duration: 0.5 }, 'open+=0.45')
      .set('#intro', { display: 'none' });
  } else { gsap.set('#intro', { display: 'none' }); tl.addLabel('open', 0); }
  tl.call(() => document.body.classList.remove('is-loading'), null, 'open+=0.3')
    .to(M.view.drop, { 0: 1, duration: 1.1, ease: 'power4.out' }, 'open+=0.35')
    .to(M.view.drop, { 1: 1, duration: 1.1, ease: 'power4.out' }, 'open+=0.5')
    .to(M.view.drop, { 2: 1, duration: 1.1, ease: 'power4.out' }, 'open+=0.65')
    .to(M.view, { lifts: 1, duration: 0.9, ease: 'power2.out' }, 'open+=1.2')
    .to(M.view, { ents: 1, duration: 0.6, ease: 'back.out(2)' }, 'open+=1.6')
    .to('.nav', { yPercent: 0, duration: 0.9 }, 'open+=0.5')
    .to('.hero-copy .eyebrow .mask > span', { yPercent: 0, duration: 0.9 }, 'open+=0.55')
    .to('#triad .mask > span', { yPercent: 0, duration: 1.1, stagger: 0.13, ease: 'expo.out' }, 'open+=0.65')
    .call(() => setStage('ask'), null, 'open+=1.0')
    .to('.fade', { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 'open+=1.25')
    .call(() => M.start(), null, 'open+=1.9');
  if (params.has('t') || params.has('nointro')) tl.progress(1);
  /* ---------- inside the main site: first make the one button the only thing to do ---------- */
  if (params.has('focus')) {
    const f = document.createElement('div'); f.className = 'focus'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', 'Try the planner');
    f.innerHTML = '<div class="fx"><p class="fk">Try it first</p><button class="btn" type="button">Ask for a transfer<span class="arr">→</span></button><p class="fs">Ask for one bed move. Watch the planner pick a robot and book the lift.</p><button class="fl" type="button">Just look around</button></div>';
    document.body.appendChild(f);
    const close = (ask) => { if (f.classList.contains('gone')) return; f.classList.add('gone'); if (ask && M) setTimeout(() => M.ask(), 150); setTimeout(() => f.remove(), 700); try { parent.postMessage({ jindoFocus: 'done' }, '*'); } catch (e) {} };
    f.querySelector('.btn').addEventListener('click', () => close(true));
    f.querySelector('.fl').addEventListener('click', () => close(false));
    q('#askBtn').addEventListener('click', () => close(false));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false); });
    requestAnimationFrame(() => f.classList.add('on'));
  }   // inside the main site: show the finished picture at once

  /* ---------- nav ---------- */
  ScrollTrigger.create({ start: 40, onUpdate: (s) => q('#nav').classList.toggle('scrolled', s.scroll() > 40) });

  /* ---------- hero leaves: the model sinks, the copy lifts ---------- */
  gsap.to('#map, #labels', { yPercent: 12, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-copy', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '70% top', scrub: true } });

  /* ---------- reveals ---------- */
  qa('.rv').forEach((el) => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%' } }));
  qa('.num').forEach((el) => { const o = { v: 0 }; gsap.to(o, { v: +el.dataset.to, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)), scrollTrigger: { trigger: el, start: 'top 88%' } }); });

  /* ---------- the face: drives in, blinks, watches the pointer ---------- */
  const eyes = q('#eyes'), body = q('#faceBody'), stageEl = q('#faceStage');
  if (eyes) {
    gsap.from(body, { x: 520, opacity: 0, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: stageEl, start: 'top 78%' } });
    gsap.from('#bar', { scaleX: 0, transformOrigin: '50% 50%', duration: 0.9, delay: 0.9, ease: 'power2.out', scrollTrigger: { trigger: stageEl, start: 'top 78%' } });
    gsap.set('.eye', { transformOrigin: '50% 80%' });
    const blink = () => { gsap.to('.eye', { scaleY: 0.08, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.in' }); gsap.delayedCall(2.4 + Math.random() * 3, blink); };
    gsap.delayedCall(2, blink);
    const ex = gsap.quickTo(eyes, 'x', { duration: 0.5, ease: 'power3.out' }), ey = gsap.quickTo(eyes, 'y', { duration: 0.5, ease: 'power3.out' });
    window.addEventListener('pointermove', (e) => {
      const r = stageEl.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), dy = (e.clientY - (r.top + r.height * 0.55)) / (window.innerHeight / 2);
      ex(gsap.utils.clamp(-1, 1, dx) * 46); ey(gsap.utils.clamp(-1, 1, dy) * 12);
    });
    gsap.to('#bar', { opacity: 0.62, duration: 1.3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }

  /* ---------- render opens as it reaches the middle of the screen ---------- */
  gsap.to('#render', { clipPath: 'inset(0% 0% round 22px)', ease: 'none', scrollTrigger: { trigger: '#render', start: 'top 90%', end: 'top 25%', scrub: true } });
  gsap.to('#render img', { scale: 1, ease: 'none', scrollTrigger: { trigger: '#render', start: 'top 90%', end: 'bottom 40%', scrub: true } });
})();
