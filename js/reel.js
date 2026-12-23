/* A picture sequence that follows the scroll, for the film in chapter 01 and the turning robot in chapter 02.
   The sharp pictures are a short H.264 clip, decoded frame by frame (WebCodecs): every 6th frame stands on its own, so any
   frame is at most six decodes away. Two lighter sets of the same pictures make sure there is always something to show:
   `tiny` ships inside js/clips.js and is there from the first moment, `light` follows in under a second on a slow line.
   A browser without WebCodecs gets single pictures instead of the clip. */
window.JindoReel = (() => {
  const KEEP = 24, KEEP_LIGHT = 16;                      // decoded pictures held around the scroll position
  const disk = location.protocol === 'file:', L = window.JindoLoad;
  const reels = {};
  const script = (src, name) => new Promise((res) => {   // from disk fetch() is refused, so the same bytes ship as a script
    const s = document.createElement('script'); s.src = src; s.onerror = () => res(null); document.head.appendChild(s);
    s.onload = () => { const b = atob(window[name] || ''), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); window[name] = null; res(u); };
  });

  function make(C) {
    const n = C.count, ver = '?v=' + C.v, lastFile = C.files.length - 1, listeners = [];
    const tiny = [], light = new Map(), lightBm = new Map(), sharp = new Map(), files = [], asked = {};
    let target = 0, dir = 1, awake = false, ahead = false, mode = null, dec = null, busy = false, fails = 0, loading = 0, spare = false;
    const tell = (i) => listeners.forEach((f) => f(i));
    const near = (map, i, max) => { let b = -1, d = max + 1; for (const k of map.keys()) { const e = Math.abs(k - i); if (e < d) { d = e; b = k; } } return b < 0 ? null : [b, d]; };
    const trim = (map, keep) => { if (map.size > keep) [...map.keys()].sort((a, b) => Math.abs(b - target) - Math.abs(a - target)).slice(0, map.size - keep).forEach((k) => { const v = map.get(k); if (v.close) v.close(); map.delete(k); }); };

    C.tiny.forEach((b, k) => { const im = new Image(); im.onload = () => { tiny.push([C.light[0].at[k], im]); tell(); }; im.src = 'data:image/webp;base64,' + b; });

    /* ---- download: light set, then the part of the clip being watched, then its neighbours, then the rest ---- */
    function plan() {
      const c = Math.floor(target / C.seg), l = [];
      if (!disk) l.push(['light', 0]);
      if (mode === 'clip' && !disk) {
        l.push(['file', c], ['light', 1], ['file', c + dir], ['file', c - dir]);
        if (ahead) for (let d = 2; d <= lastFile; d++) l.push(['file', c + d], ['file', c - d]);
      } else if (!disk) l.push(['light', 1]);
      if (mode === 'clip' && !disk && spare && !files.some(Boolean)) for (let d = 5; d >= 0; d--) l.unshift(['pic', target + d * dir]);      // no clip gets through: single pictures meanwhile
      if (mode === 'pictures') for (let d = 0; d < 20; d++) { l.push(['pic', target + d * dir]); if (d && d < 5) l.push(['pic', target - d * dir]); }
      return l;
    }
    function load() {
      if (!awake) return;
      for (const [kind, k] of plan()) {
        if (loading >= (mode === 'pictures' || spare ? 6 : 2)) return;
        const id = kind + k; if (asked[id] || (kind === 'file' && (k < 0 || k > lastFile)) || (kind === 'pic' && (k < 0 || k >= n))) continue;
        asked[id] = true; loading++;
        get(kind, k).catch(() => { setTimeout(() => { asked[id] = false; load(); }, 4000); }).finally(() => { loading--; load(); });
        if (id === 'light0') return;                     // the first light set has the line to itself
      }
    }
    async function get(kind, k) {
      if (kind === 'pic') {
        const im = new Image(); im.decoding = 'async'; im.src = C.pattern.replace('{i}', String(k).padStart(4, '0')) + ver; await im.decode();
        sharp.set(k, im); trim(sharp, 48); for (const key of Object.keys(asked)) if (key.startsWith('pic') && Math.abs(+key.slice(3) - target) > 60) asked[key] = false; return tell(k);
      }
      if (kind === 'light') {
        const s = C.light[k], b = await L.bytes(s.file + ver); let o = 0;
        s.at.forEach((i, q) => { light.set(i, new Blob([b.subarray(o, o + s.sizes[q])], { type: 'image/webp' })); o += s.sizes[q]; });
        return lights();
      }
      files[k] = await L.bytes(C.files[k] + ver, k === Math.floor(target / C.seg) ? 'now' : 'later'); work();
    }
    let lit = false;
    async function lights() {                            // unpack the light pictures around the target
      if (lit || !awake) return; lit = true;
      for (;;) {
        const k = [...light.keys()].filter((i) => !lightBm.has(i) && Math.abs(i - target) < 40).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
        if (k === undefined || !awake) break;
        try { lightBm.set(k, await createImageBitmap(light.get(k))); trim(lightBm, KEEP_LIGHT); if (!awake) drop(); else tell(k); } catch (e) { light.delete(k); }
        if (lightBm.size >= KEEP_LIGHT && !lightBm.has(k)) break;   // it was the farthest one and went straight out again
      }
      lit = false;
    }

    /* ---- decode: one group of six at a time, nearest to the scroll position first ---- */
    const cfg = { codec: C.codec, codedWidth: C.width, codedHeight: C.height, optimizeForLatency: true };
    const offs = C.sizes.map(((o) => (s, i) => { if (i % C.seg === 0) o = 0; const v = o; o += s; return v; })(0));
    function fresh() {
      dec = new VideoDecoder({
        output: async (f) => {
          const i = Math.round(f.timestamp / 1000);
          try { const bm = await createImageBitmap(f); const old = sharp.get(i); if (old) old.close(); if (awake) { sharp.set(i, bm); tell(i); } else bm.close(); } catch (e) { fails++; } finally { f.close(); }
        },
        error: () => { fails++; dec = null; },
      });
      dec.configure(cfg);
    }
    const has = (g) => { for (let i = g * C.gop; i < Math.min(n, g * C.gop + C.gop); i++) if (!sharp.has(i)) return false; return true; };
    async function work() {
      if (busy || !awake || mode !== 'clip') return;
      const g = Math.floor(target / C.gop), last = Math.floor((n - 1) / C.gop);
      const next = [g, g + dir, g - dir].find((k) => k >= 0 && k <= last && !has(k) && files[Math.floor(k * C.gop / C.seg)]);
      if (next === undefined) return;
      busy = true;
      try {
        if (!dec || dec.state !== 'configured') fresh();
        for (let i = next * C.gop; i < Math.min(n, next * C.gop + C.gop); i++) dec.decode(new EncodedVideoChunk({ type: i % C.gop ? 'delta' : 'key', timestamp: i * 1000, data: files[Math.floor(i / C.seg)].subarray(offs[i], offs[i] + C.sizes[i]) }));
        await dec.flush(); await 0;
      } catch (e) { fails++; dec = null; }
      busy = false; trim(sharp, KEEP);
      if (fails > 3) { mode = 'pictures'; return load(); }
      setTimeout(work);
    }
    async function choose() {
      if (mode) return; mode = 'wait';
      let ok = 'VideoDecoder' in window && 'createImageBitmap' in window;
      if (ok) try { ok = (await VideoDecoder.isConfigSupported(cfg)).supported; } catch (e) { ok = false; }
      if (ok && disk) {
        const all = C.disk && await script(...C.disk); ok = !!all;
        if (all) { let o = 0; C.files.forEach((_, f) => { let len = 0; for (let i = f * C.seg; i < Math.min(n, (f + 1) * C.seg); i++) len += C.sizes[i]; files[f] = all.subarray(o, o + len); o += len; }); }
      }
      mode = ok ? 'clip' : 'pictures'; load(); work();
      if (ok && !disk) setTimeout(() => { if (!files.some(Boolean)) { spare = true; load(); } }, 9000);
    }
    function drop() { for (const m of [sharp, lightBm]) { m.forEach((v) => v.close && v.close()); m.clear(); } for (const k of Object.keys(asked)) if (k.startsWith('pic')) delete asked[k]; if (dec && dec.state !== 'closed') dec.close(); dec = null; }

    return {
      clip: C,
      on(f) { listeners.push(f); return this; },
      wake() { if (awake) return; awake = true; choose(); load(); lights(); work(); },
      sleep() { if (!awake) return; awake = false; drop(); },               // the downloads stay, the unpacked pictures go
      rest() { ahead = !(L.frugal && L.frugal()); load(); },
      warm() { if (!disk && !awake) L.bytes(C.light[0].file + ver, 'later').then(() => L.bytes(C.files[0] + ver, 'later')).catch(() => {}); },
      want(i, d) { if (d) dir = d; if (i === target && sharp.has(i)) return; target = i; load(); lights(); work(); },
      /* the best picture for frame i: sharp if it is close, else light, else tiny. [picture, frame, 'sharp' | 'light' | 'tiny'] */
      best(i) {
        const s = near(sharp, i, 12), l = near(lightBm, i, 12);
        if (s && (!l || s[1] <= l[1] + 4)) return [sharp.get(s[0]), s[0], 'sharp'];
        if (l) return [lightBm.get(l[0]), l[0], 'light'];
        let b = null; for (const t of tiny) if (!b || Math.abs(t[0] - i) < Math.abs(b[0] - i)) b = t;
        return b && [b[1], b[0], 'tiny'];
      },
    };
  }
  return { open: (k) => reels[k] = reels[k] || make(window.JINDO_CLIPS[k]) };
})();
