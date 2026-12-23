/* The scroll film as short H.264 clips, decoded frame by frame while the visitor scrolls (WebCodecs).
   A video codec stores only what changes between frames, so 564 sharp 1600 px frames weigh less than the
   old 1280 px pictures. Every 6th frame stands on its own, so any frame is at most six decodes away.
   start(man, onFrame) resolves to { want(i, dir), best(i) }, or to null where the browser cannot do it;
   js/site.js then falls back to the picture frames in film/f and film/s. */
window.JindoReel = (() => {
  const KEEP = 30;                                       // decoded frames held around the scroll position

  async function start(man, onFrame) {
    const R = man && man.reel;
    if (!R || !('VideoDecoder' in window) || !('createImageBitmap' in window)) return null;
    const cfg = { codec: R.codec, codedWidth: R.width, codedHeight: R.height, optimizeForLatency: true };
    try { if (!(await VideoDecoder.isConfigSupported(cfg)).supported) return null; } catch (e) { return null; }

    const n = R.sizes.length, clips = [], asked = [], cache = new Map();
    let target = 0, dir = 1, dec = null, busy = false, dead = false, fails = 0;

    /* ---- download: the clip being watched first, then the ones after it ---- */
    const offs = R.sizes.map((_, i) => { let o = 0; for (let k = i - i % R.seg; k < i; k++) o += R.sizes[k]; return o; });
    const local = location.protocol === 'file:' ? await new Promise((res) => {   // from disk fetch() is refused, so the same bytes ship as a script
      const s = document.createElement('script'); s.src = 'film/reel.data.js';
      s.onload = () => { const b = atob(window.__JINDO_REEL || ''), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); window.__JINDO_REEL = null; res(u); };
      s.onerror = () => res(null); document.head.appendChild(s);
    }) : null;
    if (local) R.files.forEach((_, c) => { const a = c * R.seg, z = Math.min(n, a + R.seg); let o = 0; for (let k = 0; k < a; k++) o += R.sizes[k]; let len = 0; for (let k = a; k < z; k++) len += R.sizes[k]; clips[c] = local.subarray(o, o + len); });
    else if (location.protocol === 'file:') return null;
    let loading = 0, all = false, lost = 0;
    const quit = () => { if (!dead) { dead = true; onFrame(-1); } };      // clips cannot be fetched: use the picture frames
    function load() {
      if (local || dead) return;
      const c = Math.floor(target / R.seg);
      const order = [c, c + dir, c - dir]; if (all) for (let d = 2; d < R.files.length; d++) order.push(c + d, c - d);
      for (const k of order) {
        if (loading >= 2) return;
        if (k < 0 || k >= R.files.length || asked[k]) continue;
        asked[k] = true; loading++;
        fetch(R.files[k] + (man.v ? '?v=' + man.v : '')).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
          .then((b) => { clips[k] = new Uint8Array(b); }, () => { if (++lost > 4) return quit(); setTimeout(() => { asked[k] = false; load(); }, 2000); })
          .finally(() => { loading--; load(); work(); });
      }
    }

    /* ---- decode: one group of six at a time, nearest to the scroll position first ---- */
    function fresh() {
      dec = new VideoDecoder({
        output: async (f) => {
          const i = Math.round(f.timestamp / 1000);
          try { const bm = await createImageBitmap(f); const old = cache.get(i); if (old) old.close(); cache.set(i, bm); onFrame(i); } catch (e) { fails++; } finally { f.close(); }
        },
        error: () => { fails++; dec = null; },
      });
      dec.configure(cfg);
    }
    const has = (g) => { for (let i = g * R.gop; i < Math.min(n, g * R.gop + R.gop); i++) if (!cache.has(i)) return false; return true; };
    function trim() {
      if (cache.size <= KEEP) return;
      [...cache.keys()].sort((a, b) => Math.abs(b - target) - Math.abs(a - target)).slice(0, cache.size - KEEP).forEach((i) => { cache.get(i).close(); cache.delete(i); });
    }
    async function work() {
      if (busy || dead) return;
      const g = Math.floor(target / R.gop), last = Math.floor((n - 1) / R.gop);
      const next = [g, g + dir, g - dir].find((k) => k >= 0 && k <= last && !has(k) && clips[Math.floor(k * R.gop / R.seg)]);
      if (next === undefined) return;
      busy = true;
      try {
        if (!dec || dec.state !== 'configured') fresh();
        for (let i = next * R.gop; i < Math.min(n, next * R.gop + R.gop); i++) {
          const o = offs[i];
          dec.decode(new EncodedVideoChunk({ type: i % R.gop ? 'delta' : 'key', timestamp: i * 1000, data: clips[Math.floor(i / R.seg)].subarray(o, o + R.sizes[i]) }));
        }
        await dec.flush();
        await 0;
      } catch (e) { fails++; dec = null; }
      busy = false; trim();
      if (fails > 3) { dead = true; return onFrame(-1); }   // tell the page to use the picture frames instead
      setTimeout(work);
    }
    load();
    return {
      want(i, d) { if (d) dir = d; if (i !== target || !cache.has(i)) { target = i; load(); work(); } },
      rest() { all = true; load(); },
      best(i) { for (let d = 0; d < R.gop * 2; d++) for (const k of [i - d * dir, i + d * dir]) if (cache.has(k)) return [cache.get(k), k]; return null; },
      get dead() { return dead; },
    };
  }
  return { start };
})();
