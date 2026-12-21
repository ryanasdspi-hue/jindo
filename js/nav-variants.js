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
  .nv-hub .top{display:grid;grid-template-columns:1.1fr 1fr;gap:4vw;align-items:center}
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
  .nv-end{min-height:100vh;display:grid;place-items:center;padding:110px 5vw 70px;background:#EEEDEB;color:#141415;font-family:Inter,system-ui,sans-serif;text-align:center}
  .nv-end .in{width:min(1040px,100%)}
  .nv-end .eb{font-family:"Plex Mono",monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#4A505C}
  .nv-end .done{display:inline-flex;align-items:center;gap:10px;margin-bottom:28px}
  .nv-end .done i{width:22px;height:22px;border-radius:50%;background:#063170;color:#fff;font-style:normal;font-size:13px;display:grid;place-items:center}
  .nv-end h2{font-family:Playfair,Georgia,serif;font-weight:400;font-size:clamp(44px,6.4vw,96px);line-height:1;letter-spacing:-.04em;margin:14px 0 16px}
  .nv-end p{font-size:17px;color:#4A505C;max-width:560px;margin:0 auto}
  .nv-end .pv{margin:30px auto 0;width:min(760px,100%);aspect-ratio:16/7;max-height:34vh;background:#ddd center/cover;cursor:pointer}
  .nv-end .row{display:flex;gap:12px;justify-content:center;margin-top:30px;flex-wrap:wrap}
  .nv-end button{font:500 16px Inter,system-ui,sans-serif;padding:17px 28px;border:0;cursor:pointer}
  .nv-end .go{background:#063170;color:#fff}
  .nv-end .go:hover{background:#2275D1}
  .nv-end .home{background:transparent;color:#063170;box-shadow:inset 0 0 0 1.5px #063170}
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
  function show(id, scrollTarget) {
    const c = CH.find((x) => x.id === id) || CH[0];
    cur = c;
    CH.forEach((x) => els(x).forEach((e) => e.classList.toggle('nv-off', x !== c)));
    $('#rail') && $('#rail').classList.toggle('nv-off', c.id !== 'story');
    const hub = $('.nv-hub'); if (hub) hub.classList.add('nv-off');
    $$('.nv-bar [data-ch]').forEach((b) => b.classList.toggle('on', b.dataset.ch === c.id));
    const cnt = $('.nv-count'); if (cnt) cnt.textContent = `${c.n} of 0${CH.length}`;
    history.replaceState(null, '', '#' + c.id);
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
    const prev = `<div class="done eb"><i>✓</i>End of chapter ${cur.n} · ${cur.t}</div>`;
    e.innerHTML = nx
      ? `<div class="in">${prev}<div class="eb">Next · chapter ${nx.n} of 0${CH.length}</div><h2>${nx.t}</h2>${nx.line ? `<p>${nx.line}</p>` : ''}
         ${nx.img ? `<div class="pv" data-act="next" style="background-image:url(${nx.img})" role="img" aria-label="${nx.t}"></div>` : ''}
         <div class="row"><button class="go" data-act="next">Continue to ${nx.t} →</button><button class="home" data-act="home">All chapters</button></div></div>`
      : `<div class="in">${prev}<h2>Thank you for reading.</h2><p>JindoMed is a student team entering the Conrad Challenge 2026–2027. Everything shown is a design model or a simulation.</p>
         <div class="row"><button class="go" data-act="home">Back to all chapters</button><button class="home" data-act="first">Start again from 01</button></div></div>`;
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
  function home() {
    cur = null;
    CH.forEach((x) => els(x).forEach((e) => e.classList.add('nv-off')));
    $('#rail') && $('#rail').classList.add('nv-off');
    $('.nv-hub').classList.remove('nv-off'); const ep = $('.nv-end'); if (ep) ep.classList.add('nv-off');
    $('.nv-bar').classList.add('nv-off'); $('.nv-next').classList.remove('show');
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0); refresh();
  }
  function hub() {
    const h = document.createElement('section'); h.className = 'nv-hub';
    h.innerHTML = `<div class="top"><div><div class="eb">JindoMed · Conrad Challenge 2026–2027</div><h1>Every bed move, planned as one.</h1>
      <p>A low robot designed to move the stretcher types we have profiled, and a scheduler that decides who goes, which way and when. Pick a chapter.</p></div><div class="pic" role="img" aria-label="JindoBase design model in a hospital corridor"></div></div>
      <div class="cards">${CH.filter((c) => c.img).map((c) => `<button class="card" data-go="${c.id}"><div class="im" style="background-image:url(${c.img})"></div><div class="t"><div class="eb">${c.n}</div><h3>${c.t}</h3><span>${c.line}</span><em>Open →</em></div></button>`).join('')}</div>
      <div class="how"><b>↓</b>Click a chapter to open it. New here? Start with 01, then press “Continue” at the end of each chapter.</div>
      <p class="foot">Design model and simulation only. Nothing has been built or tested in a hospital. <a href="#contact" data-go="contact">Contact →</a></p>`;
    $('main#top').prepend(h);
    const f = $('.card', h); if (f) f.classList.add('first');
    nudge(h);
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
  function start() {
    if (mode === 'a') { bar(false); const h = location.hash.slice(1); show(CH.some((c) => c.id === h) ? h : CH[0].id); }
    if (mode === 'c') { bar(true); hub(); const h = location.hash.slice(1); if (CH.some((c) => c.id === h)) { $('.nv-bar').classList.remove('nv-off'); show(h); } else home(); }
    if (mode === 'b') pager();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
