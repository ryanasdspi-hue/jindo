/* Downloads that survive a bad connection. Every file is tried again when it fails or stops arriving, and what the
   visitor is looking at goes before what may be needed later. `now` = this chapter, `later` = the next one. */
window.JindoLoad = (() => {
  const wait = (ms) => new Promise((r) => { const t = setTimeout(done, ms); function done() { clearTimeout(t); removeEventListener('online', done); r(); } addEventListener('online', done); });
  const QUIET = 10000, TRIES = 7;                        // give up on a transfer after 10 s without a byte, and on a file after 7 tries

  async function once(url, prio) {
    const stop = new AbortController(); let t = setTimeout(() => stop.abort(), QUIET);
    try {
      const r = await fetch(url, { signal: stop.signal, priority: prio === 'now' ? 'high' : 'low' });
      if (!r.ok) throw new Error(url + ' ' + r.status);
      if (!r.body) return new Uint8Array(await r.arrayBuffer());
      const parts = [], rd = r.body.getReader(); let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; clearTimeout(t); t = setTimeout(() => stop.abort(), QUIET); parts.push(value); n += value.length; }
      const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; }
      return all;
    } finally { clearTimeout(t); }
  }
  async function bytes(url, prio = 'now') {
    for (let k = 0; ; k++) {
      try { return await once(url, prio); } catch (e) { if (k + 1 >= TRIES) throw e; await wait(Math.min(12000, 600 * 2 ** k)); }
    }
  }
  const json = async (url, prio) => JSON.parse(new TextDecoder().decode(await bytes(url, prio)));

  /* ---- pictures in the page: a tiny version of the same picture (js/blur.js) stands in until the sharp one is there ---- */
  const blur = window.JINDO_BLUR || {};
  const key = (im) => (im.getAttribute('src') || '').split('?')[0];
  function under(im) { const b = blur[key(im)]; if (b && !im.dataset.blur) { im.dataset.blur = '1'; im.style.backgroundImage = `url(data:image/webp;base64,${b})`; im.style.backgroundSize = '100% 100%'; } }
  function again(im) {
    const k = +(im.dataset.try || 0); if (k >= TRIES) return; im.dataset.try = k + 1;
    wait(Math.min(12000, 600 * 2 ** k)).then(() => { if (im.isConnected && !im.naturalWidth) im.src = im.getAttribute('src'); });
  }
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') again(e.target); }, true);
  const scan = (r) => { if (r.tagName === 'IMG') under(r); else if (r.querySelectorAll) r.querySelectorAll('img').forEach(under); };
  scan(document);
  document.querySelectorAll('img').forEach((im) => { if (im.complete && !im.naturalWidth && im.loading !== 'lazy' && key(im)) again(im); });   // failed before this script ran
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n)))).observe(document.documentElement, { childList: true, subtree: true });

  /* ---- pages inside the page: load again until the page inside says it is there ---- */
  function frame(f, there) {
    let k = 0; const src = f.dataset.src;                // every try is a new frame: changing the address of an old one would add a step to the history
    const ok = () => { if (location.protocol === 'file:') return true; try { return there(f.contentWindow); } catch (e) { return false; } };
    const go = () => { const n = f.cloneNode(); n.src = src + (k ? (src.includes('?') ? '&' : '?') + 'try=' + k : ''); f.replaceWith(n); f = n; setTimeout(() => { if (!ok() && ++k < 5) go(); }, 15000 + 8000 * k); };
    go();
  }

  /* ---- chapters: js/nav-variants.js says which one is open ---- */
  const LATER = {                                        // the first things a chapter shows
    robot: ['img/pics/dock.webp', 'img/inside-explode.webp', 'img/pics/under.webp'],
    cloud: ['cloud/embed.html?nointro&focus&v=7', 'cloud/css/site.css?v=6', 'cloud/js/planner.js', 'cloud/js/map.js?v=r7', 'cloud/js/site.js?v=r7'],
    team: ['img/team/group-2s.webp', 'img/pics/transfer.webp'],
  };
  const ORDER = ['story', 'robot', 'cloud', 'team', 'contact'], fetched = new Set();
  let chapter = null, token = 0;
  const frugal = () => { const c = navigator.connection; return !!c && (c.saveData || /2g/.test(c.effectiveType || '')); };
  // resolves once nothing has been downloading for a second
  const settled = async () => { for (let last = -1, calm = 0; calm < 2;) { await wait(500); const n = busy + performance.getEntriesByType('resource').length; calm = n === last && !busy ? calm + 1 : 0; last = n; } };
  let busy = 0;
  const track = (p) => { busy++; const f = () => { busy--; }; p.then(f, f); return p; };
  async function open(id) {
    chapter = id; const mine = ++token;
    dispatchEvent(new CustomEvent('jindo:chapter', { detail: id }));
    await wait(1500); await settled();
    const next = ORDER[ORDER.indexOf(id) + 1]; if (mine !== token || !next || frugal() || location.protocol === 'file:') return;
    dispatchEvent(new CustomEvent('jindo:next', { detail: next }));
    for (const u of LATER[next] || []) { if (mine !== token) return; if (!fetched.has(u)) { fetched.add(u); await bytes(u, 'later').catch(() => fetched.delete(u)); } }
  }
  performance.setResourceTimingBufferSize && performance.setResourceTimingBufferSize(1000);
  return { bytes: (u, p) => track(bytes(u, p)), json: (u, p) => track(json(u, p)), frame, open, frugal, get chapter() { return chapter; } };
})();
