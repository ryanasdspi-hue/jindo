/* A small shared-timetable planner (cooperative A* in space and time).
   Every robot books the cells and the lift it will use, tick by tick, before it moves.
   This is a simplified teaching version of the dispatch idea, not the simulation behind our results. */
(function () {
  const W = 16, H = 7, F = 3, PER = W * H;
  const LIFT_X = [2, 6, 9, 13], CROSS_X = [0, 5, 10, 15], LIFT_TICKS = 3, PICK_TICKS = 4;

  const id = (x, y, f) => f * PER + y * W + x;
  const xy = (n) => ({ f: Math.floor(n / PER), y: Math.floor((n % PER) / W), x: n % W });
  const isCorr = (x, y) => y === 2 || y === 4 || (y === 3 && CROSS_X.includes(x));
  const liftIdx = (x, y) => (y === 3 ? LIFT_X.indexOf(x) : -1);
  const isRoom = (x, y) => (y === 1 || y === 5) && x % 2 === 0;
  const walk = (x, y) => x >= 0 && x < W && y >= 0 && y < H && (isCorr(x, y) || liftIdx(x, y) >= 0 || isRoom(x, y));

  /* static graph */
  const adj = new Map();
  for (let f = 0; f < F; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!walk(x, y)) continue;
    const out = [], L = liftIdx(x, y) >= 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!walk(nx, ny)) continue;
      const nL = liftIdx(nx, ny) >= 0;
      if ((L || nL) && dx !== 0) continue;            // lift doors open to the corridors only
      if (isRoom(x, y) && isRoom(nx, ny)) continue;
      out.push({ to: id(nx, ny, f), c: 1 });
    }
    if (L) { if (f > 0) out.push({ to: id(x, y, f - 1), c: LIFT_TICKS, v: 1 }); if (f < F - 1) out.push({ to: id(x, y, f + 1), c: LIFT_TICKS, v: 1 }); }
    adj.set(id(x, y, f), out);
  }
  const rooms = [];
  for (let f = 0; f < F; f++) for (const y of [1, 5]) for (let x = 0; x < W; x += 2) rooms.push(id(x, y, f));

  /* a lift is one resource on every floor: one car per shaft */
  const resOf = (n) => { const p = xy(n), l = liftIdx(p.x, p.y); return l >= 0 ? 'L' + l : n; };

  function dist(goal, allowLift) {             // Dijkstra over the static graph, from the goal
    const d = new Map([[goal, 0]]), q = [goal];
    while (q.length) {
      q.sort((a, b) => d.get(a) - d.get(b));
      const u = q.shift();
      for (const e of adj.get(u)) {
        if (e.v && allowLift != null && liftIdx(xy(u).x, 3) !== allowLift) continue;
        const nd = d.get(u) + e.c;
        if (!d.has(e.to) || nd < d.get(e.to)) { d.set(e.to, nd); if (!q.includes(e.to)) q.push(e.to); }
      }
    }
    return d;
  }
  function staticPath(a, b, lift) {            // shortest path ignoring other robots, forced through one lift
    const d = dist(b, lift); if (!d.has(a)) return null;
    const p = [a]; let u = a;
    while (u !== b) { let best = null; for (const e of adj.get(u)) { if (e.v && lift != null && liftIdx(xy(u).x, 3) !== lift) continue; if (d.has(e.to) && d.get(e.to) + e.c === d.get(u)) { best = e.to; break; } } if (best == null) return null; u = best; p.push(u); }
    return { nodes: p, cost: d.get(a) };
  }

  const table = new Map();                      // "resource@tick" -> robot id
  const key = (r, t) => r + '@' + t;
  const free = (n, t, me) => { const o = table.get(key(resOf(n), t)); return o === undefined || o === me; };
  let bookings = 0;

  /* space-time A*: returns one entry per tick {n, t, v} where v marks ticks spent riding between floors */
  function leg(me, start, t0, goal, blocked) {
    const h = dist(goal), open = [{ n: start, t: t0, g: 0, f: h.get(start), prev: null }], seen = new Set();
    const LIMIT = t0 + 260;
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f || (open[i].f === open[bi].f && open[i].g > open[bi].g)) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur.n === goal) { const out = []; for (let s = cur; s; s = s.prev) out.unshift(s); return expand(out); }
      const k = cur.n + ':' + cur.t; if (seen.has(k)) continue; seen.add(k);
      if (cur.t > LIMIT) continue;
      const moves = adj.get(cur.n).concat([{ to: cur.n, c: 1, w: 1 }]);
      for (const e of moves) {
        if (blocked.has(e.to) && e.to !== goal && e.to !== start) continue;
        if (!e.w && rooms.includes(e.to) && e.to !== goal) continue;       // never cut through a room
        let ok = true;
        for (let i = 1; i <= e.c && ok; i++) ok = free(e.to, cur.t + i, me);
        if (ok && !e.w && !e.v) {                                           // no swapping places head-on
          const o = table.get(key(resOf(e.to), cur.t));
          if (o !== undefined && o !== me && table.get(key(resOf(cur.n), cur.t + 1)) === o) ok = false;
        }
        if (!ok) continue;
        const g = cur.g + e.c;
        open.push({ n: e.to, t: cur.t + e.c, g, f: g + h.get(e.to), prev: cur, v: e.v });
      }
    }
    return null;
  }
  function expand(states) {
    const out = [{ n: states[0].n, t: states[0].t }];
    for (let i = 1; i < states.length; i++) {
      const a = states[i - 1], b = states[i];
      for (let t = a.t + 1; t < b.t; t++) out.push({ n: b.n, t, v: 1, from: a.n, k: (t - a.t) / (b.t - a.t) });
      out.push({ n: b.n, t: b.t, from: a.n, v: b.v ? 1 : 0, k: 1 });
    }
    return out;
  }

  /* plan park -> pickup -> (hold the bed) -> destination and book it all */
  function plan(me, park, from, to, t0, blocked) {
    const a = park === from ? [{ n: park, t: t0 }] : leg(me, park, t0, from, blocked);
    if (!a) return null;
    const tp = a[a.length - 1].t, hold = [];
    for (let i = 1; i <= PICK_TICKS; i++) hold.push({ n: from, t: tp + i, hold: 1 });
    a.forEach((s) => table.set(key(resOf(s.n), s.t), me));        // book leg one before planning leg two
    hold.forEach((s) => table.set(key(resOf(s.n), s.t), me));
    const b = leg(me, from, tp + PICK_TICKS, to, blocked);
    if (!b) { a.concat(hold).forEach((s) => table.delete(key(resOf(s.n), s.t))); return null; }
    b.forEach((s) => table.set(key(resOf(s.n), s.t), me));
    const path = a.concat(hold, b.slice(1));
    let lift = -1; path.forEach((s) => { if (s.v) lift = liftIdx(xy(s.n).x, 3); });
    if (lift >= 0) bookings++;
    return { path, pickAt: tp, carryFrom: tp + PICK_TICKS, end: path[path.length - 1].t, lift };
  }
  function prune(t) { for (const k of table.keys()) if (+k.split('@')[1] < t) table.delete(k); }

  window.JindoPlanner = { W, H, F, LIFT_X, CROSS_X, LIFT_TICKS, id, xy, isCorr, isRoom, liftIdx, rooms, plan, prune, staticPath, table, key, resOf, get bookings() { return bookings; } };
})();
