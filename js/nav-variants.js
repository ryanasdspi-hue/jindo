/* Chapters: the site opens in chapter 01, one chapter is on screen at a time, and each one ends on a panel
   that waits for a click. Nothing moves on by itself, and every chapter has a way back to the one before. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('nv', 'nv-c');

  const CH = [
    { id: 'story', n: '01', t: 'How it works', sel: ['#open', '#film'], img: 'film/f/0072.webp', line: 'How one transfer is meant to work, from the request to arrival. A scroll story.' },
    { id: 'robot', n: '02', t: 'The robot', s: 'Robot', sel: ['#seqB', '#dock', '#inside', '#structure', '#face'], img: 'img/pics/dock-s.webp', line: 'JindoBase, the design model.' },
    { id: 'cloud', n: '03', t: 'JindoCloud', s: 'Cloud', sel: ['#cloud'], img: 'film/f/0324.webp', line: 'The planner, live in your browser.' },
    { id: 'team', n: '04', t: 'Market and team', s: 'Market', sel: ['#market', '#people', '.film-cta', '#specs', '#faq'], img: 'img/team/group-2s.webp', line: 'Who would buy it, what else exists, the plan, and the people behind it.' },
    { id: 'contact', n: '05', t: 'About', sel: ['#contact'], img: 'img/pics/transfer.webp', line: '' },
  ];
  const WORD = ['one', 'two', 'three', 'four', 'five'];
  const els = (c) => c.sel.flatMap((s) => $$(s));
  const chapterOf = (el) => CH.find((c) => els(c).some((e) => e === el || e.contains(el)));

  const css = document.createElement('style');
  css.textContent = `
  .nv-off{display:none!important}
  .nv-bar{position:fixed;top:0;left:0;right:0;z-index:70;height:72px;display:flex;align-items:center;gap:6px;padding:0 3vw;background:rgba(238,237,235,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid #d9d8d4;font-family:Inter,system-ui,sans-serif}
  .nv-bar img{height:24px;margin-right:4vw;cursor:pointer}
  .nv-bar button{font:inherit;font-size:14px;color:#4A505C;background:none;border:0;padding:10px 16px;border-radius:999px;cursor:pointer;white-space:nowrap}
  .nv-bar button b{font-family:"Plex Mono",monospace;font-weight:400;font-size:10.5px;opacity:.6;margin-right:7px}
  .nv-bar button.on{background:#063170;color:#fff}
  .nv-prog{position:fixed;left:0;top:70px;z-index:71;pointer-events:none;height:3px;background:#2275D1;width:0;transition:width .2s}
  .nv-bar .nv-count{margin-left:auto;font-family:"Plex Mono",monospace;font-size:11px;letter-spacing:.1em;color:#4A505C}
  .nv-next{position:fixed;right:3vw;bottom:28px;z-index:70;background:#063170;color:#fff;border:0;padding:15px 22px;font:500 15px Inter,system-ui,sans-serif;cursor:pointer;opacity:0;pointer-events:none;transform:translateY(10px);transition:.35s}
  .nv-next.show{opacity:1;pointer-events:auto;transform:none}
  html.nv-c #nav{display:none!important}
  html.nv-c #rail{top:96px}
  @media (max-width:820px){.nv-bar{overflow-x:auto;padding:0 12px}.nv-bar img{margin-right:10px}.nv-bar .nv-count{display:none}.nv-bar button{padding:9px 11px;font-size:13px}.nv-bar button b{display:none}}
  .nv-bar .sh{display:none}
  @media (max-width:640px){.nv-bar{justify-content:space-between;gap:0;padding:0 10px}.nv-bar img{display:none}.nv-bar button{padding:10px clamp(6px,2.4vw,16px);font-size:clamp(12px,3.6vw,15px)}.nv-bar .lg{display:none}.nv-bar .sh{display:inline}}
  .nv-next{display:none!important}
  /* shared buttons */
  .nv-btn{--bg:#063170;display:inline-flex;align-items:center;gap:14px;font:500 16px Inter,system-ui,sans-serif;color:#fff;background:var(--bg);border:0;border-radius:999px;padding:8px 8px 8px 26px;cursor:pointer;transition:background .3s,transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s;box-shadow:0 10px 26px rgba(6,49,112,.18)}
  .nv-btn i{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#fff;color:#063170;font-style:normal;font-size:18px;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
  .nv-btn:hover{--bg:#2275D1;transform:translateY(-2px);box-shadow:0 16px 34px rgba(34,117,209,.28)}
  .nv-btn:hover i{transform:translateX(4px)}
  .nv-btn:focus-visible,.nv-link:focus-visible{outline:2px solid #2275D1;outline-offset:4px}
  .nv-link{font:500 15px Inter,system-ui,sans-serif;color:#063170;background:none;border:0;padding:10px 4px;cursor:pointer;background-image:linear-gradient(#063170,#063170);background-size:0 1.5px;background-repeat:no-repeat;background-position:0 100%;transition:background-size .35s}
  .nv-link:hover{background-size:100% 1.5px}
  /* end of chapter */
  .nv-end{min-height:100vh;display:grid;place-items:center;padding:110px 5vw 90px;background:#EEEDEB;color:#141415;font-family:Inter,system-ui,sans-serif;text-align:center}
  .nv-end .in{width:min(980px,100%);display:flex;flex-direction:column;align-items:center}
  .nv-end .tick{width:64px;height:64px;margin-bottom:28px}
  .nv-end .tick circle{fill:none;stroke:#c9d5e4;stroke-width:2}
  .nv-end .tick path{fill:none;stroke:#063170;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40}
  .nv-end h2{font-family:Playfair,Georgia,serif;font-weight:400;font-size:clamp(52px,8vw,128px);line-height:.95;letter-spacing:-.045em;margin:0}
  .nv-end .sub{font-size:18px;color:#4A505C;margin-top:18px}
  .nv-end .up{margin-top:64px;display:flex;align-items:center;gap:22px;background:#fff;padding:12px 12px 12px 12px;text-align:left;cursor:pointer;border:0;font:inherit;color:inherit;border-radius:20px;box-shadow:0 1px 0 #e2e1dd;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s;width:min(560px,100%)}
  .nv-end .up:hover{transform:translateY(-3px);box-shadow:0 18px 36px rgba(6,49,112,.12)}
  .nv-end .up .th{width:120px;aspect-ratio:4/3;border-radius:12px;background:#ddd center/cover;flex:none}
  .nv-end .up small{display:block;font:11px "Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#8AA6C6}
  .nv-end .up b{display:block;font-weight:500;font-size:22px;letter-spacing:-.02em;margin-top:4px}
  .nv-end .up .nv-btn{margin-left:auto;padding:0;box-shadow:none;background:none}
  .nv-end .up .nv-btn i{background:#063170;color:#fff}
  .nv-end .up:hover .nv-btn i{background:#2275D1;transform:translateX(4px)}
  .nv-end .up{position:relative;overflow:hidden}
  .nv-end .up .keep{display:block;font-style:normal;font-size:13px;color:#7a7b80;margin-top:6px}
  .nv-veil{position:fixed;inset:0;z-index:65;background:#EEEDEB;opacity:0;pointer-events:none;transition:opacity .5s ease}
  .nv-veil.on{opacity:1;pointer-events:auto;transition-duration:.28s}
  .nv-prev{position:fixed;left:3vw;top:90px;z-index:60;display:inline-flex;align-items:center;gap:10px;padding:8px 18px 8px 8px;border:0;border-radius:999px;background:rgba(255,255,255,.92);color:#063170;font:500 14px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(6,49,112,.14);transition:opacity .3s,transform .3s}
  .nv-prev[hidden]{display:none}
  .nv-prev i{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#063170;color:#fff;font-style:normal}
  .nv-prev:hover{transform:translateX(-3px)}
  .nv-prev.gone{opacity:0;pointer-events:none}
  .nv-end .row{display:flex;gap:18px;justify-content:center;align-items:center;margin-top:22px;flex-wrap:wrap}
  .nv-end.play .tick path{animation:nvDraw .7s .15s cubic-bezier(.6,0,.2,1) forwards}
  .nv-end.play h2,.nv-end.play .sub,.nv-end.play .up,.nv-end.play .row{animation:nvRise .9s cubic-bezier(.2,.8,.2,1) both}
  .nv-end.play h2{animation-delay:.2s}.nv-end.play .sub{animation-delay:.32s}.nv-end.play .up{animation-delay:.5s}.nv-end.play .row{animation-delay:.62s}
  @keyframes nvDraw{to{stroke-dashoffset:0}}
  @keyframes nvRise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
  @keyframes nvFade{to{opacity:1}}
  @media (prefers-reduced-motion:reduce){.nv-end *{animation:none!important;opacity:1!important}.nv-end .tick path{stroke-dashoffset:0}}
  @media (max-width:820px){.nv-end .up .th{width:84px}}
  @media (max-width:820px){.nv-end h2{font-size:42px}}
  @media (max-height:660px){.nv-end{padding:96px 5vw 40px}.nv-end .tick{width:44px;height:44px;margin-bottom:14px}.nv-end h2{font-size:clamp(38px,6vw,72px)}.nv-end .up{margin-top:34px}}
  @media (max-height:520px){.nv-end{padding:92px 5vw 24px}.nv-end .tick{display:none}.nv-end h2{font-size:38px}.nv-end .sub{margin-top:8px;font-size:15px}.nv-end .up{margin-top:20px}.nv-end .up .th{width:84px}.nv-end .row{margin-top:8px}}
  `;
  document.head.appendChild(css);

  const logo = () => { const i = document.createElement('img'); i.src = 'img/logo.webp'; i.alt = 'JindoMed'; return i; };
  const refresh = () => { window.dispatchEvent(new Event('resize')); if (window.ScrollTrigger) ScrollTrigger.refresh(); };

  /* ---------- one chapter on screen ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null;
  // narrow screens: the bar scrolls sideways, keep the open chapter in the middle of it
  const inView = () => { const b = $('.nv-bar .on'), br = b && b.parentNode; if (b && br.scrollWidth > br.clientWidth) br.scrollLeft = b.offsetLeft - (br.clientWidth - b.offsetWidth) / 2; };
  function show(id, scrollTarget, how) {
    const c = CH.find((x) => x.id === id) || CH[0];
    cur = c;
    CH.forEach((x) => els(x).forEach((e) => e.classList.toggle('nv-off', x !== c)));
    $('#rail') && $('#rail').classList.toggle('nv-off', c.id !== 'story');
    $$('.nv-bar [data-ch]').forEach((b) => { const on = b.dataset.ch === c.id; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }); [0, 400, 1200].forEach((ms) => setTimeout(inView, ms));
    const cnt = $('.nv-count'); if (cnt) cnt.textContent = `${c.n} of 0${CH.length}`;
    if (how === 'first') history.replaceState({ nv: c.id }, '', location.pathname + location.search);
    else if (how !== 'pop') history[how === 'replace' || location.hash === '#' + c.id ? 'replaceState' : 'pushState']({ nv: c.id }, '', '#' + c.id);
    window.scrollTo(0, 0); refresh();
    requestAnimationFrame(() => { refresh(); if (scrollTarget && scrollTarget.id === 'film') dispatchEvent(new CustomEvent('jindoSecond', { detail: 15 })); else if (scrollTarget) scrollTarget.scrollIntoView(); });      // the film starts out of the dark opening: go to its first scene with words
    prevLink();
    endPanel();
    updNext();
    JindoLoad.open(c.id);
  }
  // a click between chapters: fade to the paper colour, swap, fade back in
  let veil = null, moving = false, wish = null;
  function go(id, target) {
    if (moving) { wish = [id, target]; return; }         // a second click during the fade counts
    if (calm) return show(id, target);
    if (!veil) { veil = document.createElement('div'); veil.className = 'nv-veil'; document.body.appendChild(veil); }
    moving = true; void veil.offsetWidth; veil.classList.add('on');
    setTimeout(() => {
      show(id, target);
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { moving = false; if (wish && wish[0] !== cur.id) { const w = wish; wish = null; return go(...w); } wish = null; veil.classList.remove('on'); }, 60)));
    }, 300);
  }
  // at the top of chapters 02 to 05: the way back to the one before
  function prevLink() {
    let b = $('.nv-prev'); const pv = CH[CH.indexOf(cur) - 1];
    if (!b) { b = document.createElement('button'); b.className = 'nv-prev'; document.body.appendChild(b); addEventListener('scroll', () => b.classList.toggle('gone', scrollY > 120), { passive: true }); }
    b.hidden = !pv; b.classList.remove('gone');
    if (pv) { b.innerHTML = `<i aria-hidden="true">←</i>${pv.n} ${pv.t}`; b.setAttribute('aria-label', `Back to chapter ${pv.n}, ${pv.t}`); b.onclick = () => go(pv.id); }
  }
  function endPanel() {
    let e = $('.nv-end');
    if (!e) { e = document.createElement('section'); e.className = 'nv-end'; $('main#top').appendChild(e); }
    e.classList.toggle('nv-off', !cur);
    if (!cur) return;
    const i = CH.indexOf(cur), nx = CH[i + 1];
    const tick = '<svg class="tick" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M20 33l8 8 16-18"/></svg>';
    const pv = CH[i - 1], back = pv ? `<div class="row"><button class="nv-link" data-act="prev">← Back to chapter ${WORD[i - 1]}, ${pv.t}</button></div>` : '';
    e.innerHTML = nx
      ? `<div class="in">${tick}<h2>End of chapter ${WORD[i]}</h2><p class="sub">${cur.t}</p>
         <button class="up" data-act="next" aria-label="Continue to chapter ${nx.n}, ${nx.t}">${nx.img ? `<span class="th" style="background-image:url(${nx.img})"></span>` : ''}<span><small>Up next · ${nx.n}</small><b>${nx.t}</b><em class="keep">Click to open</em></span><span class="nv-btn" aria-hidden="true"><i>→</i></span></button>
         ${back}</div>`
      : `<div class="in">${tick}<h2>The end</h2><p class="sub">Thank you for reading.</p>
         <div class="row" style="margin-top:48px"><button class="nv-btn" data-act="first">Start again from chapter one <i>→</i></button></div>${back}</div>`;
    e.classList.remove('play');
    if (!e._io) { e._io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) x.target.classList.add('play'); }), { threshold: .35 }); e._io.observe(e); }
    $$('[data-act]', e).forEach((b) => { b.onclick = () => { const a = b.dataset.act; if (a === 'next') nextChapter(); else if (a === 'prev') go(CH[CH.indexOf(cur) - 1].id); else go(CH[0].id); }; });
  }
  function updNext() {
    const nx = $('.nv-next'); if (!nx || !cur) return;
    const i = CH.indexOf(cur), last = i === CH.length - 1;
    nx.textContent = (last ? 'Back to the start ↑' : `Next: ${CH[i + 1].t} →`);
    const end = document.documentElement.scrollHeight - innerHeight;
    nx.classList.toggle('show', end <= 0 || scrollY > end - innerHeight * .9);
    const pr = $('.nv-prog'); if (pr) pr.style.width = (end > 0 ? scrollY / end * 100 : 100) + '%';
  }
  function nextChapter() {
    const i = CH.indexOf(cur);
    go(CH[i === CH.length - 1 ? 0 : i + 1].id);
  }
  // in-page links (#film, #specs, …) switch to the chapter that holds them
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    if (a.dataset.seek !== undefined && cur && cur.id === 'story') return;   // the film rail scrolls inside its own chapter (js/site.js)
    const id = a.getAttribute('href').slice(1); if (!id) return;
    if (CH.some((c) => c.id === id)) { e.preventDefault(); e.stopPropagation(); return go(id); }
    const t = document.getElementById(id); if (!t) return;
    const c = chapterOf(t); if (!c) return;
    e.preventDefault(); e.stopPropagation(); if (c === cur) show(c.id, t); else go(c.id, t);
  }, true);

  // A turned phone or a new window width makes the pages longer or shorter: stay at what was in the middle of the screen.
  // (Chapter 01 does the same by the second of its film, js/site.js.)
  function keepPlace() {
    let mark = null, w = innerWidth, timer = 0;
    const note = () => {
      if (innerWidth !== w || !cur || cur.id === 'story' || $('.drawer.open')) return;
      let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (!e) return;
      e = e.closest('#seqB') || e; if (!e.closest('main')) return;
      const r = e.getBoundingClientRect(); mark = [e, r.height ? (innerHeight / 2 - r.top) / r.height : 0, cur];
    };
    const back = () => { if (!mark || mark[2] !== cur) return; const [e, k] = mark, r = e.getBoundingClientRect(); if (r.height) scrollTo(0, scrollY + r.top + r.height * k - innerHeight / 2); };
    addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(note, 140); }, { passive: true });
    addEventListener('resize', () => {
      if (innerWidth === w) return; w = innerWidth; clearTimeout(timer);
      const m = mark; [60, 350, 900].forEach((ms) => setTimeout(() => { if (innerWidth === w && mark === m) { back(); inView(); clearTimeout(timer); } }, ms)); setTimeout(note, 1200);
    });
  }

  function bar() {
    const b = document.createElement('div'); b.className = 'nv-bar';
    const l = logo(); l.onclick = () => go(CH[0].id); b.appendChild(l);
    CH.forEach((c) => { const t = document.createElement('button'); t.dataset.ch = c.id; t.setAttribute('aria-label', c.t); t.innerHTML = `<b>${c.n}</b>` + (c.s ? `<span class="lg">${c.t}</span><span class="sh">${c.s}</span>` : c.t); t.onclick = () => go(c.id); b.appendChild(t); });
    const n = document.createElement('span'); n.className = 'nv-count'; b.appendChild(n);
    const p = document.createElement('i'); p.className = 'nv-prog';
    document.body.appendChild(b); document.body.appendChild(p);
    const nx = document.createElement('button'); nx.className = 'nv-next'; nx.onclick = nextChapter; document.body.appendChild(nx);
    addEventListener('scroll', updNext, { passive: true }); addEventListener('resize', updNext); keepPlace();
  }

  addEventListener('popstate', (e) => {
    if ($('.drawer.open')) return;
    const h = location.hash.slice(1);
    if (!h) { if (cur !== CH[0]) show(CH[0].id, null, 'pop'); return; }
    if (CH.some((c) => c.id === h)) { if (!cur || cur.id !== h) { $('.nv-bar').classList.remove('nv-off'); show(h, null, 'pop'); } return; }
    const t = document.getElementById(h), c = t && chapterOf(t);
    if (c && c !== cur) { $('.nv-bar').classList.remove('nv-off'); show(c.id, t, 'pop'); }
  });
  function cue() {
    const c = document.createElement('div'); c.className = 'nv-scroll'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = 'Scroll<i></i>'; document.body.appendChild(c);
    const upd = () => {
      const room = document.documentElement.scrollHeight - innerHeight > 200;
      const top = scrollY < 60;
      const hero = cur && cur.id === 'story';            // chapter 01 opens with its own button over a dark picture
      c.classList.toggle('show', room && top && cur && (cur.id === 'story' || cur.id === 'robot'));
      c.classList.toggle('light', !!hero);
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
    setInterval(upd, 1500); setTimeout(upd, 300);
  }
  function start() {
    bar();
    const h = location.hash.slice(1);
    if (h === 'face' || h === 'd-faces') {
      show('robot', $('#face'), 'replace');
      if (h === 'd-faces') requestAnimationFrame(() => $('[data-open="d-faces"]').click());
    } else if (CH.some((c) => c.id === h)) show(h, null, 'replace');
    else { const t = h && document.getElementById(h), c = t && chapterOf(t); c ? show(c.id, t, 'replace') : show(CH[0].id, null, 'first'); }
    cue();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
