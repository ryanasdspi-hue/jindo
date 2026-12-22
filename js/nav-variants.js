/* Three navigation trials on the same page, picked by ?nav=a|b|c (no parameter = the page as it is).
   a  chapter tabs: a fixed tab bar, one chapter on screen at a time, "Next chapter" at the end
   b  pages + dots: every scroll, arrow key or swipe moves one full page; dots on the right jump
   c  hub: a short home page with four cards; each card opens one chapter with a way back      */
(function () {
  const q = new URLSearchParams(location.search).get('nav');
  if (q === 'orig') return;
  const mode = /^[abc]$/.test(q || '') ? q : 'c';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('nv', 'nv-' + mode);

  const CH = [
    { id: 'story', n: '01', t: 'One bed move', sel: ['#film'], img: 'film/f/0120.webp', line: 'How one transfer works, from the request to arrival. A 45-second scroll story.' },
    { id: 'robot', n: '02', t: 'The robot', sel: ['#seqB', '#dock', '#inside', '#structure', '#face'], img: 'img/atlas/white/c3.webp', line: 'JindoBase, the design model.' },
    { id: 'cloud', n: '03', t: 'JindoCloud', sel: ['#cloud'], img: 'film/f/0479.webp', line: 'The planner, live in your browser.' },
    { id: 'team', n: '04', t: 'Market and team', sel: ['#market', '#team', '.film-cta', '#specs', '#faq'], img: 'img/atlas/fill/f3.webp', line: 'Who buys it, what else exists, the plan, and the people behind it.' },
    { id: 'contact', n: '05', t: 'Contact', sel: ['#contact'], img: null, line: '' },
  ];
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
  .nv-bar .nv-back{color:#063170;box-shadow:inset 0 0 0 1.5px #c9d5e4;margin-right:10px}
  .nv-bar .nv-back:hover{box-shadow:inset 0 0 0 1.5px #063170}
  .nv-bar .nv-prog{position:absolute;left:0;bottom:-1px;height:3px;background:#2275D1;width:0;transition:width .2s}
  .nv-bar .nv-count{margin-left:auto;font-family:"Plex Mono",monospace;font-size:11px;letter-spacing:.1em;color:#4A505C}
  .nv-next{position:fixed;right:3vw;bottom:28px;z-index:70;background:#063170;color:#fff;border:0;padding:15px 22px;font:500 15px Inter,system-ui,sans-serif;cursor:pointer;opacity:0;pointer-events:none;transform:translateY(10px);transition:.35s}
  .nv-next.show{opacity:1;pointer-events:auto;transform:none}
  html.nv-a #nav,html.nv-c #nav{display:none!important}
  html.nv-a #rail,html.nv-c #rail{top:96px}
  @media (max-width:820px){.nv-bar{overflow-x:auto;padding:0 12px}.nv-bar img{margin-right:10px}.nv-bar .nv-count{display:none}.nv-bar button{padding:9px 11px;font-size:13px}}
  /* b: dots */
  .nv-dots{position:fixed;right:22px;top:50%;transform:translateY(-50%);z-index:70;display:flex;flex-direction:column;gap:13px;align-items:flex-end;font-family:Inter,system-ui,sans-serif}
  .nv-dots button{display:flex;align-items:center;gap:10px;background:none;border:0;cursor:pointer;font-size:12px;color:transparent;padding:0;transition:color .25s}
  .nv-dots:hover button,.nv-dots button.on{color:#4A505C}
  .nv-dots button.on{color:#063170;font-weight:600}
  .nv-dots i{display:block;width:9px;height:9px;border-radius:50%;border:1.5px solid #8AA6C6;background:rgba(238,237,235,.8)}
  .nv-dots button.on i{background:#063170;border-color:#063170;width:11px;height:11px}
  .nv-page{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:70;font-family:"Plex Mono",monospace;font-size:11px;letter-spacing:.1em;color:#4A505C;background:rgba(238,237,235,.9);padding:7px 12px}
  @media (max-width:820px){.nv-dots{right:8px;gap:10px}.nv-dots button{font-size:0}}
  /* c: hub */
  .nv-hub{min-height:100vh;padding:120px 4vw 60px;background:#EEEDEB;color:#141415;font-family:Inter,system-ui,sans-serif}
  .nv-hub .top{display:grid;grid-template-columns:1.1fr 1fr;gap:4vw;align-items:center;min-height:calc(100vh - 180px)}
  .nv-hub .go{display:flex;gap:22px;align-items:center;margin-top:30px;flex-wrap:wrap}
  .nv-hub p.fine{font-size:13px;color:#7a7b80;margin-top:22px}
  .nv-hub .cards{scroll-margin-top:24px}
  .nv-hub h1{font-family:Playfair,Georgia,serif;font-weight:400;font-size:clamp(40px,5vw,76px);line-height:1.02;letter-spacing:-.035em;margin:14px 0 18px}
  .nv-hub .eb{font-family:"Plex Mono",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#4A505C}
  .nv-hub p{font-size:17px;line-height:1.6;color:#4A505C;max-width:520px}
  .nv-hub .pic{aspect-ratio:16/9;background:url(film/f/0000.webp) center/cover}
  .nv-hub .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:6vh}
  .nv-hub .card{background:#fff;cursor:pointer;display:flex;flex-direction:column;border:0;padding:0;text-align:left;font:inherit;color:inherit;transition:transform .3s,box-shadow .3s}
  .nv-hub .card:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(6,49,112,.12)}
  .nv-hub .card .im{aspect-ratio:4/3;background-size:cover;background-position:center}
  .nv-hub .card .t{padding:16px 18px 20px}
  .nv-hub .card h3{font-size:22px;font-weight:500;letter-spacing:-.02em;margin:6px 0}
  .nv-hub .card span{font-size:13px;color:#5f6064}
  .nv-hub .card em{display:block;font-style:normal;color:#2275D1;font-size:13px;margin-top:12px}
  .nv-hub .foot{margin-top:5vh;font-size:13px;color:#5f6064}
  .nv-hub .foot a{color:#063170}
  @media (max-width:820px){.nv-hub .top{grid-template-columns:1fr}.nv-hub .cards{grid-template-columns:1fr 1fr}}
  .nv-back{background:#063170!important;color:#fff!important}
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
  .nv-end .up .meter{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#2275D1;transform:scaleX(var(--carry,0));transform-origin:left;transition:transform .25s ease-out}
  .nv-end .up.carry{box-shadow:0 0 0 2px #2275D1}
  .nv-end .row{display:flex;gap:18px;justify-content:center;align-items:center;margin-top:22px;flex-wrap:wrap}
  .nv-end.play .tick path{animation:nvDraw .7s .15s cubic-bezier(.6,0,.2,1) forwards}
  .nv-end.play h2,.nv-end.play .sub,.nv-end.play .up,.nv-end.play .row{animation:nvRise .9s cubic-bezier(.2,.8,.2,1) both}
  .nv-end.play h2{animation-delay:.2s}.nv-end.play .sub{animation-delay:.32s}.nv-end.play .up{animation-delay:.5s}.nv-end.play .row{animation-delay:.62s}
  @keyframes nvDraw{to{stroke-dashoffset:0}}
  @keyframes nvRise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
  /* home: full-screen invitation */
  .nv-inv{min-height:100vh;margin:8vh -4vw -60px;display:grid;place-items:center;text-align:center;background:#fff;position:relative;overflow:hidden;padding:12vh 5vw}
  .nv-inv .stage{width:min(760px,92vw);height:190px;position:relative;margin:0 auto 6vh}
  .nv-inv .floor{position:absolute;left:0;right:0;bottom:22px;height:2px;background:linear-gradient(90deg,transparent,#c9d5e4 15%,#c9d5e4 85%,transparent)}
  .nv-inv .rig{position:absolute;left:50%;bottom:24px;width:420px;margin-left:-210px;transform:translateX(-120vw)}
  .nv-inv svg{display:block;width:100%;height:auto;overflow:visible}
  .nv-inv h2{font-family:Playfair,Georgia,serif;font-weight:400;font-size:clamp(48px,7.4vw,118px);line-height:.95;letter-spacing:-.045em;margin:0;color:#141415}
  .nv-inv h2 span{display:inline-block;opacity:0;transform:translateY(40px)}
  .nv-inv .sub{font-size:18px;color:#4A505C;margin:22px 0 42px;opacity:0}
  .nv-inv .nv-btn{opacity:0;transform:scale(.6);font-size:17px;padding:10px 10px 10px 30px}
  .nv-inv .nv-btn i{width:48px;height:48px}
  .nv-inv p{max-width:none!important}
  .nv-inv .fine{position:absolute;left:0;right:0;bottom:26px;font-size:12px;color:#8a8b8f}
  .nv-inv .fine a{color:#063170}
  .nv-inv.play .rig{animation:nvGlide 1.9s cubic-bezier(.16,.84,.24,1) forwards}
  .nv-inv.play h2 span{animation:nvRise 1s cubic-bezier(.2,.8,.2,1) forwards}
  .nv-inv.play h2 span:nth-child(2){animation-delay:.08s}.nv-inv.play h2 span:nth-child(3){animation-delay:.16s}.nv-inv.play h2 span:nth-child(4){animation-delay:.24s}.nv-inv.play h2 span:nth-child(5){animation-delay:.32s}
  .nv-inv.play .sub{animation:nvFade .8s .9s forwards}
  .nv-inv.play .nv-btn{animation:nvPop .7s 1.5s cubic-bezier(.34,1.56,.64,1) forwards}
  .nv-inv .wheel{transform-box:fill-box;transform-origin:center}
  .nv-inv.play .wheel{animation:nvSpin 1.9s cubic-bezier(.16,.84,.24,1)}
  @keyframes nvGlide{0%{transform:translateX(-120vw)}82%{transform:translateX(10px)}100%{transform:none}}
  @keyframes nvSpin{to{transform:rotate(1080deg)}}
  @keyframes nvFade{to{opacity:1}}
  @keyframes nvPop{to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.nv-inv .rig,.nv-inv h2 span,.nv-inv .sub,.nv-inv .nv-btn{animation:none!important;opacity:1!important;transform:none!important}.nv-end *{animation:none!important;opacity:1!important}.nv-end .tick path{stroke-dashoffset:0}}
  @media (max-width:820px){.nv-end .up .th{width:84px}.nv-inv .rig{width:300px;margin-left:-150px}.nv-inv .stage{height:140px}}
  .nv-next{display:none!important}
  .nv-hub .card{position:relative;overflow:hidden}
  .nv-hub .card.first{box-shadow:0 0 0 2px #2275D1}
  .nv-hub .card.first::before{content:"Start here";position:absolute;top:12px;left:12px;z-index:1;background:#2275D1;color:#fff;font:600 12px Inter,system-ui,sans-serif;padding:7px 11px;animation:nvPulse 1.8s ease-in-out infinite}
  @keyframes nvPulse{0%,100%{box-shadow:0 0 0 0 rgba(34,117,209,.55)}50%{box-shadow:0 0 0 9px rgba(34,117,209,0)}}
  .nv-hub .card .im{transition:transform .5s}
  .nv-hub .card:hover .im{transform:scale(1.04)}
  .nv-hub .card em{font-weight:600}
  .nv-hub .how{display:flex;align-items:center;gap:12px;margin-top:5vh;font-size:15px;color:#063170}
  .nv-hub .how b{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#063170;color:#fff;font-size:13px;flex:none}
  .nv-nudge{position:fixed;left:50%;bottom:26px;transform:translate(-50%,160%);z-index:95;display:flex;align-items:center;gap:16px;background:#063170;color:#fff;padding:14px 14px 14px 22px;font:15px Inter,system-ui,sans-serif;box-shadow:0 16px 40px rgba(6,49,112,.3);transition:transform .45s cubic-bezier(.2,.8,.2,1)}
  .nv-nudge.show{transform:translate(-50%,0)}
  .nv-nudge button{font:600 14px Inter,system-ui,sans-serif;background:#fff;color:#063170;border:0;padding:11px 16px;cursor:pointer}
  @media (max-width:820px){.nv-end h2{font-size:42px}.nv-nudge{left:12px;right:12px;transform:translateY(160%);flex-wrap:wrap}.nv-nudge.show{transform:none}}
  `;
  document.head.appendChild(css);

  const logo = () => { const i = document.createElement('img'); i.src = 'img/logo.webp'; i.alt = 'JindoMed'; return i; };
  const refresh = () => { window.dispatchEvent(new Event('resize')); if (window.ScrollTrigger) ScrollTrigger.refresh(); };

  /* ---------- one chapter on screen (a and c) ---------- */
  let cur = null;
  function show(id, scrollTarget, how) {
    const c = CH.find((x) => x.id === id) || CH[0];
    cur = c;
    CH.forEach((x) => els(x).forEach((e) => e.classList.toggle('nv-off', x !== c)));
    $('#rail') && $('#rail').classList.toggle('nv-off', c.id !== 'story');
    const hub = $('.nv-hub'); if (hub) hub.classList.add('nv-off');
    $$('.nv-bar [data-ch]').forEach((b) => b.classList.toggle('on', b.dataset.ch === c.id));
    const cnt = $('.nv-count'); if (cnt) cnt.textContent = `${c.n} of 0${CH.length}`;
    if (how !== 'pop') history[how === 'replace' || location.hash === '#' + c.id ? 'replaceState' : 'pushState']({ nv: c.id }, '', '#' + c.id);
    window.scrollTo(0, 0); refresh();
    requestAnimationFrame(() => { refresh(); if (scrollTarget) scrollTarget.scrollIntoView(); });
    endPanel();
    updNext();
  }
  function endPanel() {
    let e = $('.nv-end');
    if (!e) { e = document.createElement('section'); e.className = 'nv-end'; $('main#top').appendChild(e); }
    e.classList.toggle('nv-off', !cur);
    if (!cur) return;
    const i = CH.indexOf(cur), nx = CH[i + 1];
    const tick = '<svg class="tick" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M20 33l8 8 16-18"/></svg>';
    e.innerHTML = nx
      ? `<div class="in">${tick}<h2>End of chapter ${cur.n}</h2><p class="sub">${cur.t}</p>
         <button class="up" data-act="next" aria-label="Continue to chapter ${nx.n}, ${nx.t}">${nx.img ? `<span class="th" style="background-image:url(${nx.img})"></span>` : ''}<span><small>Up next · ${nx.n}</small><b>${nx.t}</b><em class="keep">Keep scrolling to continue</em></span><i class="meter" aria-hidden="true"></i><span class="nv-btn" aria-hidden="true"><i>→</i></span></button>
         <div class="row"><button class="nv-link" data-act="home">All chapters</button></div></div>`
      : `<div class="in">${tick}<h2>The end.</h2><p class="sub">Thank you for reading.</p>
         <div class="row" style="margin-top:48px"><button class="nv-btn" data-act="home">All chapters <i>→</i></button><button class="nv-link" data-act="first">Start again from 01</button></div></div>`;
    e.classList.remove('play');
    if (!e._io) { e._io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) x.target.classList.add('play'); }), { threshold: .35 }); e._io.observe(e); }
    $$('[data-act]', e).forEach((b) => { b.onclick = () => { const a = b.dataset.act; if (a === 'next') nextChapter(); else if (a === 'home') (mode === 'c' ? home() : show(CH[0].id)); else show(CH[0].id); }; });
  }
  function updNext() {
    const nx = $('.nv-next'); if (!nx || !cur) return;
    const i = CH.indexOf(cur), last = i === CH.length - 1;
    nx.textContent = mode === 'c' ? (last ? '← All chapters' : `Next: ${CH[i + 1].t} →`) : (last ? 'Back to the start ↑' : `Next: ${CH[i + 1].t} →`);
    const end = document.documentElement.scrollHeight - innerHeight;
    nx.classList.toggle('show', end <= 0 || scrollY > end - innerHeight * .9);
    const pr = $('.nv-prog'); if (pr) pr.style.width = (end > 0 ? scrollY / end * 100 : 100) + '%';
  }
  function nextChapter() {
    const i = CH.indexOf(cur);
    if (i === CH.length - 1) return mode === 'c' ? home() : show(CH[0].id);
    show(CH[i + 1].id);
  }
  // in-page links (#film, #specs, …) switch to the chapter that holds them
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || mode === 'b') return;
    const id = a.getAttribute('href').slice(1); if (!id) return;
    if (CH.some((c) => c.id === id)) { e.preventDefault(); e.stopPropagation(); return show(id); }
    const t = document.getElementById(id); if (!t) return;
    const c = chapterOf(t); if (!c) return;
    e.preventDefault(); e.stopPropagation(); show(c.id, t);
  }, true);

  function bar(withBack) {
    const b = document.createElement('div'); b.className = 'nv-bar';
    const l = logo(); l.onclick = () => (mode === 'c' ? home() : show(CH[0].id)); b.appendChild(l);
    if (withBack) { const h = document.createElement('button'); h.className = 'nv-back'; h.textContent = '← All chapters'; h.onclick = home; b.appendChild(h); }
    CH.forEach((c) => { const t = document.createElement('button'); t.dataset.ch = c.id; t.innerHTML = `<b>${c.n}</b>${c.t}`; t.onclick = () => show(c.id); b.appendChild(t); });
    const n = document.createElement('span'); n.className = 'nv-count'; b.appendChild(n);
    const p = document.createElement('i'); p.className = 'nv-prog'; b.appendChild(p);
    document.body.appendChild(b);
    const nx = document.createElement('button'); nx.className = 'nv-next'; nx.onclick = nextChapter; document.body.appendChild(nx);
    addEventListener('scroll', updNext, { passive: true }); addEventListener('resize', updNext);
  }

  /* ---------- c: hub home ---------- */
  function home(how) {
    cur = null;
    CH.forEach((x) => els(x).forEach((e) => e.classList.add('nv-off')));
    $('#rail') && $('#rail').classList.add('nv-off');
    $('.nv-hub').classList.remove('nv-off'); const ep = $('.nv-end'); if (ep) ep.classList.add('nv-off');
    $('.nv-bar').classList.add('nv-off'); $('.nv-next').classList.remove('show');
    if (how !== 'pop') history[how === 'replace' || !location.hash ? 'replaceState' : 'pushState']({ nv: 'home' }, '', location.pathname + location.search);
    window.scrollTo(0, 0); refresh(); const iv = $('.nv-inv'); if (iv) iv.classList.remove('play');
  }
  addEventListener('popstate', (e) => {
    if (mode === 'b' || $('.drawer.open')) return;
    const h = location.hash.slice(1);
    if (!h) { if (mode === 'c') return cur ? home('pop') : 0; return show(CH[0].id, null, 'pop'); }
    if (CH.some((c) => c.id === h)) { if (!cur || cur.id !== h) { $('.nv-bar').classList.remove('nv-off'); show(h, null, 'pop'); } return; }
    const t = document.getElementById(h), c = t && chapterOf(t);
    if (c && c !== cur) { $('.nv-bar').classList.remove('nv-off'); show(c.id, t, 'pop'); }
  });
  const RIG = `<svg viewBox="0 0 420 150"><g fill="none" stroke="#4A505C" stroke-width="3" stroke-linecap="round"><path d="M46 40V128M374 40V128"/></g>
      <rect x="28" y="22" width="364" height="18" rx="9" fill="#8AA6C6"/><rect x="40" y="10" width="110" height="14" rx="7" fill="#EEEDEB" stroke="#c9d5e4"/>
      <g fill="#4A505C"><circle class="wheel" cx="46" cy="138" r="8"/><circle class="wheel" cx="374" cy="138" r="8"/></g>
      <rect x="72" y="94" width="276" height="38" rx="19" fill="#EEEDEB" stroke="#c9d5e4" stroke-width="2"/>
      <rect x="262" y="100" width="74" height="26" rx="13" fill="#4A505C"/>
      <g stroke="#EEEDEB" stroke-width="2.8" stroke-linecap="round" fill="none"><path d="M279 113Q284 105 289 113M309 113Q314 105 319 113"/><path d="M295 115Q299 121 303 115"/></g>
      <rect x="86" y="109" width="16" height="6" rx="3" fill="#D3262B"/><rect x="112" y="111" width="120" height="3" rx="1.5" fill="#2275D1" opacity=".5"/>
      <g fill="#4A505C"><circle class="wheel" cx="110" cy="139" r="7"/><circle class="wheel" cx="210" cy="139" r="7"/><circle class="wheel" cx="310" cy="139" r="7"/></g></svg>`;
  function hub() {
    const h = document.createElement('section'); h.className = 'nv-hub';
    h.innerHTML = `<div class="top"><div><p class="eb">JindoMed · Conrad Challenge 2026–2027</p><h1>We are JindoMed.<br>We make Jindo.</h1>
      <p>Jindo moves hospital beds. JindoBase is a low robot that slides under the bed a hospital already owns and carries it. JindoCloud books every corridor and lift on the way, so a nurse asks once and gets back to the patient.</p>
      <div class="go"><button class="nv-btn" data-go="story">See one bed move <i>→</i></button><button class="nv-link" data-act="cards">All chapters ↓</button></div>
      <p class="fine">Concept stage: a 3D design model, an app prototype and a web simulation. No physical robot yet.</p></div><div class="pic" role="img" aria-label="JindoBase design model in a hospital corridor"></div></div>
      <div class="cards">${CH.filter((c) => c.img).map((c) => `<button class="card" data-go="${c.id}"><div class="im" style="background-image:url(${c.img})"></div><div class="t"><div class="eb">${c.n}</div><h3>${c.t}</h3><span>${c.line}</span><em>Open →</em></div></button>`).join('')}</div>
      <section class="nv-inv" aria-label="Start here">
        <div class="stage" aria-hidden="true"><div class="floor"></div><div class="rig">${RIG}</div></div>
        <h2><span>Start</span> <span>with</span> <span>one</span> <span>bed</span> <span>move.</span></h2>
        <p class="sub">Chapter 01 · about a minute</p>
        <button class="nv-btn" data-go="story">Begin <i>→</i></button>
        <p class="fine">Design model and simulation only. <a href="#contact" data-go="contact">Contact</a></p>
      </section>`;
    $('main#top').prepend(h);
    const f = $('.card', h); if (f) f.classList.add('first');
    const iv = $('.nv-inv', h); new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) x.target.classList.add('play'); }), { threshold: .45 }).observe(iv);
    $('[data-act="cards"]', h).onclick = () => $('.cards', h).scrollIntoView({ behavior: 'smooth', block: 'start' });
    $$('[data-go]', h).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); $('.nv-bar').classList.remove('nv-off'); show(b.dataset.go); }));
    // c: "next" at the end of a chapter; the last one goes home
  }

  function nudge(h) {
    const n = document.createElement('div'); n.className = 'nv-nudge'; n.setAttribute('role', 'status');
    n.innerHTML = `<span>The rest of the site is inside the chapters.</span><button>Start with 01 · ${CH[0].t} →</button>`;
    document.body.appendChild(n);
    $('button', n).onclick = () => { n.classList.remove('show'); $('.nv-bar').classList.remove('nv-off'); show(CH[0].id); };
    let acc = 0, timer = 0;
    const onHome = () => !h.classList.contains('nv-off');
    const atBottom = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const poke = (d) => { if (!onHome() || !atBottom() || d <= 0) return; acc += d; if (acc > 120) { n.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => { n.classList.remove('show'); acc = 0; }, 7000); } };
    addEventListener('wheel', (e) => poke(e.deltaY), { passive: true });
    let ty = 0; addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => poke((ty - e.touches[0].clientY) * 3), { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', ' '].includes(e.key)) poke(200); });
    new MutationObserver(() => { if (!onHome()) n.classList.remove('show'); }).observe(h, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- b: one page per scroll, dots on the right ---------- */
  function pager() {
    const units = [['#film', 'Opening'], ['#seqB', 'The robot'], ['#dock', 'Under the bed'], ['#inside', 'Inside'], ['#structure', 'Structure'], ['#cloud', 'JindoCloud'], ['#market', 'Market'], ['#team', 'Team'], ['#face', 'Its face'], ['#specs', 'Design targets'], ['#faq', 'FAQ'], ['#contact', 'Contact']]
      .map(([s, t]) => ({ el: $(s), t })).filter((u) => u.el);
    let stops = [];
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    function build() {
      stops = [];
      units.forEach((u, k) => { const y0 = top(u.el), h = u.el.offsetHeight, step = innerHeight * .92;
        const n = Math.max(1, Math.round(h / step)); for (let i = 0; i < n; i++) stops.push({ y: Math.round(y0 + Math.min(i * step, Math.max(0, h - innerHeight))), u: k }); });
      stops.sort((a, b) => a.y - b.y);
      stops = stops.filter((s, i) => i === 0 || s.y - stops[i - 1].y > 40);
    }
    const dots = document.createElement('nav'); dots.className = 'nv-dots'; dots.setAttribute('aria-label', 'Pages');
    units.forEach((u, k) => { const b = document.createElement('button'); b.innerHTML = `${u.t}<i></i>`; b.onclick = () => go(stops.findIndex((s) => s.u === k)); dots.appendChild(b); });
    document.body.appendChild(dots);
    const pg = document.createElement('div'); pg.className = 'nv-page'; document.body.appendChild(pg);
    let lock = 0;
    const at = () => { let i = 0; stops.forEach((s, k) => { if (s.y <= scrollY + 6) i = k; }); return i; };
    function go(i) {
      i = Math.max(0, Math.min(stops.length - 1, i)); lock = performance.now() + 900;
      window.scrollTo({ top: stops[i].y, behavior: 'smooth' }); mark(i);
    }
    function mark(i) { const u = stops[i] ? stops[i].u : 0; $$('button', dots).forEach((b, k) => b.classList.toggle('on', k === u)); pg.textContent = `${String(i + 1).padStart(2, '0')} / ${stops.length}  ·  scroll, arrow keys or the dots`; }
    const busy = (t) => t && t.closest && (t.closest('.drawer.open') || t.closest('.car-track'));
    addEventListener('wheel', (e) => {
      if (busy(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); if (performance.now() < lock || Math.abs(e.deltaY) < 4) return;
      go(at() + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
    addEventListener('keydown', (e) => {
      if (busy(document.activeElement) || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return;
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(at() + 1); }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(at() - 1); }
      if (e.key === 'Home') { e.preventDefault(); go(0); } if (e.key === 'End') { e.preventDefault(); go(stops.length - 1); }
    });
    let ty = null;
    addEventListener('touchstart', (e) => { ty = busy(e.target) ? null : e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => { if (ty !== null) e.preventDefault(); }, { passive: false });
    addEventListener('touchend', (e) => { if (ty === null) return; const d = ty - e.changedTouches[0].clientY; ty = null; if (Math.abs(d) > 40) go(at() + (d > 0 ? 1 : -1)); });
    addEventListener('scroll', () => { if (performance.now() > lock) mark(at()); }, { passive: true });
    addEventListener('resize', () => setTimeout(build, 300));
    addEventListener('load', () => setTimeout(() => { build(); mark(at()); }, 400));
    setTimeout(() => { build(); mark(at()); }, 1200);
  }

  function switcher() {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:90;display:flex;gap:4px;align-items:center;background:rgba(20,20,21,.86);color:#fff;padding:6px 8px;font:12px Inter,system-ui,sans-serif;border-radius:999px';
    d.innerHTML = '<span style="opacity:.7;margin:0 6px">Try</span>' + [['a', 'A tabs'], ['b', 'B pages'], ['c', 'C home'], ['', 'Original']].map(([k, t]) =>
      `<a href="?${k ? 'nav=' + k : ''}" style="color:#fff;text-decoration:none;padding:5px 10px;border-radius:999px;${k === mode ? 'background:#2275D1' : ''}">${t}</a>`).join('');
    d.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.stopPropagation(); location.href = location.pathname + a.getAttribute('href'); e.preventDefault(); } }, true);
    document.body.appendChild(d);
  }
  function carryOn() {
    const NEED = 450;                      // about two or three firm wheel turns or swipes past the end
    let acc = 0, idle = 0, since = 0;
    const bar = () => $('.nv-end .up');
    const atEnd = () => cur && CH.indexOf(cur) < CH.length - 1 && !document.documentElement.classList.contains('nv-dr') &&
      !document.querySelector('.drawer.open') && scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
    const paint = () => { const b = bar(); if (b) b.style.setProperty('--carry', Math.min(1, acc / NEED)); if (b) b.classList.toggle('carry', acc > 0); };
    const push = (d) => {
      if (!atEnd() || d <= 0) { since = 0; if (acc) { acc = 0; paint(); } return; }
      const now = performance.now(); if (!since) since = now; if (now - since < 350) return;   // let a fling settle on the end panel first
      acc += Math.min(d, 260); paint();
      clearTimeout(idle); idle = setTimeout(() => { acc = 0; paint(); }, 2000);
      if (acc >= NEED) { acc = 0; paint(); nextChapter(); }
    };
    addEventListener('scroll', () => { if (!atEnd()) since = 0; else if (!since) since = performance.now(); }, { passive: true });
    addEventListener('wheel', (e) => push(e.deltaY), { passive: true });
    let ty = 0; addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => { const y = e.touches[0].clientY; push((ty - y) * 2.5); ty = y; }, { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) push(300); });
  }
  function cue() {
    const c = document.createElement('div'); c.className = 'nv-scroll'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = 'Scroll<i></i>'; document.body.appendChild(c);
    const upd = () => {
      const room = document.documentElement.scrollHeight - innerHeight > 200;
      const onHub = cur === null && !$('.nv-hub').classList.contains('nv-off');
      const top = scrollY < 60;
      const hero = cur && cur.id === 'story';            // chapter 01 opens with its own button over a dark picture
      c.classList.toggle('show', room && top && (onHub || (cur && cur.id !== 'contact' && cur.id !== 'cloud')));
      c.classList.toggle('light', !!hero);
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
    const o = new MutationObserver(upd); o.observe($('.nv-hub'), { attributes: true }); setInterval(upd, 1500); setTimeout(upd, 300);
  }
  function start() {
    if (mode === 'a' || mode === 'c') {
      bar(mode === 'c');
      if (mode === 'c') hub();
      const h = location.hash.slice(1);
      if (h === 'face' || h === 'd-faces') {
        show('robot', $('#face'), 'replace');
        if (h === 'd-faces') requestAnimationFrame(() => $('[data-open="d-faces"]').click());
      } else if (CH.some((c) => c.id === h)) show(h, null, 'replace');
      else if (mode === 'c') home('replace');
      else show(CH[0].id);
    }
    if (mode === 'b') pager();
    if (mode === 'c') { cue(); carryOn(); }
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
