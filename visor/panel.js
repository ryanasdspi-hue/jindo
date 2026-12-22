/* Project the central 4.58-inch screen onto the existing JindoBase renders.
   The UV atlas has 384 x 114 units. Only the front-centre rectangle emits light. */
(() => {
  'use strict';
  const view = document.body.dataset.view;
  const params = new URLSearchParams(location.search);
  const panel = document.createElement('canvas');
  panel.width = 960;
  panel.height = 320;
  const Q = 3;
  const atlas = document.createElement('canvas');
  atlas.width = 384 * Q;
  atlas.height = 114 * Q;
  const g = atlas.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const waiting = params.get('waiting') === '1';
  const number = params.get('battery');
  // These pages preview the design. The slider provides sample input only.
  let battery = number === null ? 60 : Number(number);
  let state = 'smile';
  let request = 0;
  let last = -Infinity;

  if (view === 'atlas') {
    window.jindoAtlas = atlas;
    window.jindoQ = Q;
  } else if (view === 'portrait') {
    const plate = document.createElement('div');
    plate.className = 'plate';
    document.body.append(plate);
    plate.append(panel);
  }

  const hero = document.querySelector('#flat');
  function projectHero() {
    // Use the original front plane in the 960 x 540 hero still.
    const w = Math.round(innerWidth * devicePixelRatio), h = Math.round(innerHeight * devicePixelRatio);
    if (hero.width !== w || hero.height !== h) {
      hero.width = w;
      hero.height = h;
    }
    const s = Math.max(w / 960, h / 540);
    const o = hero.getContext('2d');
    o.resetTransform();
    o.clearRect(0, 0, w, h);
    o.setTransform(318 * s, 117 * s, s, 64 * s, (w - 960 * s) / 2 + 362 * s, (h - 540 * s) / 2 + 294 * s);
    o.drawImage(atlas, 96 * Q, 79 * Q, 192 * Q, 35 * Q, 0, 0, 1, 1);
  }

  function paint(now) {
    request = 0;
    const animate = state === 'smile' && waiting && !reduced.matches;
    if (now - last >= 1000 / 30) {
      last = now;
      window.JindoDisplay.draw(panel, {
        waiting: animate,
        charging: state === 'charging',
        emergency: state === 'emergency',
        battery
      }, animate ? now / 1000 : 0);
      if (view !== 'portrait') {
        g.drawImage(panel, 138 * Q, 78 * Q, 108 * Q, 36 * Q);
        if (hero) projectHero();
      }
    }
    if (animate && !document.hidden) request = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(request);
    last = -Infinity;
    paint(performance.now());
  }
  function choose(name) {
    // Unknown hashes, including old bookmarks, always return to the smile.
    state = window.JindoDisplay.modes.includes(name) ? name : 'smile';
    document.body.dataset.state = state;
    document.body.setAttribute('aria-label', 'JindoBase display preview, ' + state);
    refresh();
  }
  addEventListener('message', ({source, origin, data}) => {
    if (source !== parent || origin !== location.origin || !data) return;
    if (state === 'charging' && Number.isFinite(data.jindoBattery)) {
      battery = data.jindoBattery;
      refresh();
    }
    if (hero && typeof data.jindoFaceGo === 'string') choose(data.jindoFaceGo);
  });
  addEventListener('hashchange', () => choose(location.hash.slice(1)));
  if (hero) addEventListener('resize', refresh);
  if (view === 'portrait') {
    new ResizeObserver(() => {
      // Render near the displayed resolution so small lettering keeps its strokes.
      const h = Math.max(1, Math.min(320, Math.round(panel.clientHeight * devicePixelRatio)));
      panel.width = 3 * h;
      panel.height = h;
      refresh();
    }).observe(panel);
  }
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  choose(location.hash.slice(1));
})();
