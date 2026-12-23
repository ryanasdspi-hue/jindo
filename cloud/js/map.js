/* The hero: a three-floor hospital drawn as a white tabletop model, with robots that follow
   the shared timetable from planner.js. Canvas 2D, hand-drawn isometric projection. */
(function () {
  const P = window.JindoPlanner, { W, H, F, LIFT_X } = P;
  const cv = document.getElementById('map'), labels = document.getElementById('labels');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const A = 24, B = 11, G = 176, SLAB = 7, TICK = 0.3;       // tile half-width, half-height, floor gap (units), seconds per tick
  const C = { ink: '#0A2350', blue: '#2275D1', mist: '#8AA6C6', mistD: '#6F88A9', line: '#D6DCE4', red: '#D3262B', white: '#FFFFFF', porc: '#EEEDEB', graphite: '#3F4652' };
  const view = { drop: [0, 0, 0], lifts: 0, ents: 0, s: 1, ox: 0, oy: 0, w: 0, h: 0 };
  let dpr = 1, running = false, tick = 0, frac = 0, last = 0, hover = null, featured = null, lastAuto = 0, doneCount = 0, blockCount = 0, jobSeq = 0, asked = 0;

  /* ---------- names ---------- */
  const DEPT = ['ER', 'CT 1', 'CT 2', 'MRI', 'X-ray', 'Lab', 'Endoscopy', 'Dialysis', 'OR 1', 'OR 2', 'OR 3', 'ICU', 'Recovery', 'Cath lab', 'Ultrasound', 'Pharmacy'];
  function roomName(n) { const p = P.xy(n), i = p.x / 2 + (p.y === 5 ? 8 : 0); return p.f === 0 ? DEPT[i] : 'Bed ' + (p.f + 1) + String(i + 1).padStart(2, '0'); }

  /* ---------- world ---------- */
  const robots = [], jobs = [], beds = [];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  function occupied() {
    const s = new Set(); robots.forEach((r) => s.add(r.node));
    jobs.forEach((j) => { s.add(j.from); s.add(j.to); }); beds.forEach((b) => s.add(b.node)); return s;
  }
  function seed() {
    const picks = [2, 11, 19, 28, 38, 45];
    picks.forEach((k, i) => robots.push({ id: 'J' + (i + 1), node: P.rooms[k], job: null, hx: 1, hy: 0 }));
  }
  function request(from, to, opt) {
    opt = opt || {};
    const occ = occupied(); occ.delete(from);
    if (from === to || occ.has(to) || jobs.some((j) => j.from === from || j.to === from) || beds.some((b) => b.node === from)) return null;
    const j = { id: ++jobSeq, from, to, urgent: !!opt.urgent, state: 'ask', born: performance.now(), plan: null, robot: null, alts: null };
    opt.urgent ? jobs.unshift(j) : jobs.push(j);
    beds.push({ job: j, node: from, born: performance.now(), gone: 0 });
    if (opt.feature || !featured || featured.state === 'done' || (featured.state === 'carry' && !featured.user && tick - featured.plan.carryFrom > 8)) { featured = j; j.user = !!opt.feature; }
    return j;
  }
  function autoRequest(feature, urgent) {
    const occ = occupied(), free = P.rooms.filter((r) => !occ.has(r));
    const wards = free.filter((r) => P.xy(r).f > 0), depts = free.filter((r) => P.xy(r).f === 0);
    if (!wards.length || !depts.length) return null;
    const up = Math.random() < 0.3 && !urgent;
    const a = rnd(wards), b = urgent ? (depts.find((d) => /OR|CT|ICU/.test(roomName(d))) || rnd(depts)) : rnd(depts);
    return up ? request(b, a, { feature, urgent }) : request(a, b, { feature, urgent });
  }
  function dispatch(now) {
    for (const j of jobs) {
      if (j.state !== 'ask' || now - j.born < 900) continue;
      const idle = robots.filter((r) => !r.job); if (!idle.length) continue;
      let best = null, bd = 1e9;
      idle.forEach((r) => { const sp = r.node === j.from ? { cost: 0 } : P.staticPath(r.node, j.from); if (sp && sp.cost < bd) { bd = sp.cost; best = r; } });
      if (!best) continue;
      const blocked = new Set(robots.filter((r) => r !== best).map((r) => r.node));
      const t0 = tick + 5, pl = P.plan(best.id, best.node, j.from, j.to, t0, blocked);
      if (!pl) continue;
      j.plan = pl; j.robot = best; best.job = j; j.state = 'decide'; j.t0 = t0; j.decidedAt = now;
      j.alts = LIFT_X.map((_, i) => P.xy(j.from).f === P.xy(j.to).f ? null : P.staticPath(j.from, j.to, i));
    }
  }
  function step() {                                     // once per tick
    tick++;
    jobs.forEach((j) => {
      if (!j.plan) return;
      if (j.state === 'decide' && tick >= j.t0) j.state = 'go';
      if (j.state === 'go' && tick >= j.plan.carryFrom) j.state = 'carry';
      if (j.state === 'carry' && tick >= j.plan.end) {
        j.state = 'done'; j.robot.node = j.to; j.robot.job = null; doneCount++;
        const b = beds.find((x) => x.job === j); if (b) { b.node = j.to; b.gone = performance.now() + 5200; }
      }
    });
    for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].state === 'done') jobs.splice(i, 1);
    /* honest check: do two robots ever hold the same cell or lift on the same tick? */
    const seen = new Map();
    robots.forEach((r) => { const e = entryAt(r, tick); const k = P.resOf(e ? e.n : r.node); if (seen.has(k)) blockCount++; seen.set(k, r.id); });
    if (tick % 40 === 0) P.prune(tick - 2);
  }
  function entryAt(r, t) { const j = r.job; if (!j || !j.plan) return null; const p = j.plan.path, i = t - p[0].t; return i < 0 ? p[0] : p[Math.min(i, p.length - 1)]; }

  /* ---------- projection ---------- */
  function cell(n) { const p = P.xy(n); return P.isRoom(p.x, p.y) ? { x: p.x + 1, y: p.y === 1 ? 1.15 : 5.85, f: p.f } : { x: p.x + 0.5, y: p.y + 0.5, f: p.f }; }
  function entryPos(e) { const b = cell(e.n); if (e.from == null || e.k == null) return b; const a = cell(e.from), k = e.k; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, f: a.f + (b.f - a.f) * k }; }
  function iso(x, y, f, z) {
    const fi = Math.min(F - 1, Math.max(0, Math.round(f))), d = 1 - (view.drop[fi] || 0);
    return [view.ox + (x - y) * A * view.s, view.oy + ((x + y) * B - f * G - (z || 0) - d * d * 240) * view.s];
  }
  function quad(pts, fill, stroke, lw) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = (lw || 1) * dpr; ctx.stroke(); } }
  function box(x0, y0, x1, y1, f, z0, z1, top, sideR, sideL, stroke) {
    quad([iso(x1, y0, f, z0), iso(x1, y1, f, z0), iso(x1, y1, f, z1), iso(x1, y0, f, z1)], sideR, stroke);
    quad([iso(x0, y1, f, z0), iso(x1, y1, f, z0), iso(x1, y1, f, z1), iso(x0, y1, f, z1)], sideL, stroke);
    quad([iso(x0, y0, f, z1), iso(x1, y0, f, z1), iso(x1, y1, f, z1), iso(x0, y1, f, z1)], top, stroke);
  }
  function tile(x, y, f, fill, inset) { const i = inset || 0; quad([iso(x + i, y + i, f, 0.5), iso(x + 1 - i, y + i, f, 0.5), iso(x + 1 - i, y + 1 - i, f, 0.5), iso(x + i, y + 1 - i, f, 0.5)], fill); }
  function line(a, b, col, lw, dash) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = lw * dpr; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }

  /* ---------- drawing ---------- */
  function drawFloor(f, now) {
    const a = view.drop[f]; if (a <= 0.001) return;
    ctx.globalAlpha = Math.min(1, a * 1.4);
    /* soft shadow under the slab */
    ctx.save(); ctx.shadowColor = 'rgba(10,35,80,.22)'; ctx.shadowBlur = 46 * dpr * view.s; ctx.shadowOffsetY = 26 * dpr * view.s;
    quad([iso(0, 0, f, -SLAB), iso(W, 0, f, -SLAB), iso(W, H, f, -SLAB), iso(0, H, f, -SLAB)], '#fff'); ctx.restore();
    box(0, 0, W, H, f, -SLAB, 0, '#FFFFFF', '#AFBED2', '#C6D1DF');
    /* room bands */
    quad([iso(0, 0, f, 0), iso(W, 0, f, 0), iso(W, 2, f, 0), iso(0, 2, f, 0)], '#E9EEF4');
    quad([iso(0, 5, f, 0), iso(W, 5, f, 0), iso(W, 7, f, 0), iso(0, 7, f, 0)], '#E9EEF4');
    for (let x = 0; x <= W; x += 2) { line(iso(x, 0, f, 0), iso(x, 1.55, f, 0), '#C3CEDC', 1); line(iso(x, 5.45, f, 0), iso(x, 7, f, 0), '#C3CEDC', 1); }
    line(iso(0, 2, f, 0), iso(W, 2, f, 0), '#C3CEDC', 1); line(iso(0, 5, f, 0), iso(W, 5, f, 0), '#C3CEDC', 1);
    /* back walls */
    quad([iso(0, 0, f, 0), iso(W, 0, f, 0), iso(W, 0, f, 13), iso(0, 0, f, 13)], '#DCE3EC', '#B9C6D6');
    quad([iso(0, 0, f, 0), iso(0, H, f, 0), iso(0, H, f, 13), iso(0, 0, f, 13)], '#EEF1F5', '#B9C6D6');
    /* hovered room */
    if (hover != null && P.xy(hover).f === f) { const p = P.xy(hover), y0 = p.y === 1 ? 0 : 5; quad([iso(p.x, y0, f, 0.4), iso(p.x + 2, y0, f, 0.4), iso(p.x + 2, y0 + 2, f, 0.4), iso(p.x, y0 + 2, f, 0.4)], 'rgba(34,117,209,.14)', C.blue, 1.2); }
    /* booked cells ahead of every moving robot */
    jobs.forEach((j) => {
      if (!j.plan || (j.state !== 'go' && j.state !== 'carry')) return;
      const p = j.plan.path, i0 = Math.max(0, tick - p[0].t);
      for (let i = i0 + 1; i < Math.min(p.length, i0 + 9); i++) {
        const e = p[i], q = P.xy(e.n); if (q.f !== f || e.v || P.isRoom(q.x, q.y)) continue;
        const al = 0.34 * (1 - (i - i0 - frac) / 9); tile(q.x, q.y, f, j.urgent ? `rgba(211,38,43,${al})` : `rgba(34,117,209,${al})`, 0.08);
      }
    });
    /* cores between the corridors, drawn back to front together with robots and beds */
    const items = [];
    for (let x = 0; x < W; x++) if (!P.isCorr(x, 3) && P.liftIdx(x, 3) < 0) {
      let x1 = x; while (x1 + 1 < W && !P.isCorr(x1 + 1, 3) && P.liftIdx(x1 + 1, 3) < 0) x1++;
      const xa = x, xb = x1 + 1; items.push({ d: xb + 4, draw: () => box(xa + 0.08, 3.1, xb - 0.08, 3.9, f, 0, 10, '#F4F3F0', '#A9B9CE', '#C2CEDD') }); x = x1;
    }
    if (view.ents > 0) {
      beds.forEach((b) => { const p = bedPos(b); if (p && Math.round(p.f - 0.49) === f || (p && p.f === f)) items.push({ d: p.x + p.y + 0.01, draw: () => drawBed(b, p, now) }); });
      robots.forEach((r) => { const p = robotPos(r); if (Math.floor(p.f + 0.001) === f) items.push({ d: p.x + p.y, draw: () => drawRobot(r, p) }); });
    }
    items.sort((m, n) => m.d - n.d).forEach((it) => it.draw());
    /* lift shafts: glass from this floor up to the next */
    if (view.lifts > 0) LIFT_X.forEach((lx, i) => {
      const busy = P.table.get(P.key('L' + i, tick)) !== undefined, top = (f === F - 1 ? 46 : G - SLAB) * view.lifts;
      const car = liftCar[i]; if (Math.floor(car + 0.001) === f || (f === F - 1 && car >= F - 1)) { const z = (car - f) * G; box(lx + 0.14, 3.14, lx + 0.86, 3.86, f, z, z + 20, 'rgba(34,117,209,.55)', 'rgba(34,117,209,.4)', 'rgba(34,117,209,.3)'); }
      box(lx + 0.06, 3.06, lx + 0.94, 3.94, f, 0, top, busy ? 'rgba(34,117,209,.30)' : 'rgba(138,166,198,.22)', busy ? 'rgba(34,117,209,.20)' : 'rgba(138,166,198,.17)', busy ? 'rgba(34,117,209,.12)' : 'rgba(138,166,198,.09)', busy ? 'rgba(34,117,209,.38)' : 'rgba(111,136,169,.28)');
    });
    ctx.globalAlpha = 1;
  }
  const liftCar = [0, 1, 2, 0];
  function robotPos(r) {
    const j = r.job; if (!j || !j.plan) return cell(r.node);
    const p = j.plan.path, i = tick - p[0].t; if (i < 0) return cell(p[0].n); if (i >= p.length - 1) return cell(p[p.length - 1].n);
    const a = entryPos(p[i]), b = entryPos(p[i + 1]), k = frac;
    const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) + Math.abs(dy) > 0.01) { r.hx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0; r.hy = r.hx ? 0 : Math.sign(dy); }
    const pos = { x: a.x + dx * k, y: a.y + dy * k, f: a.f + (b.f - a.f) * k };
    const l = P.liftIdx(P.xy(p[i + 1].n).x, P.xy(p[i + 1].n).y); if (l >= 0 && (p[i + 1].v || p[i].v)) liftCar[l] = pos.f;
    return pos;
  }
  function bedPos(b) {
    const j = b.job; if (j.state === 'carry' || (j.state === 'done' && j.robot && false)) return robotPos(j.robot);
    return cell(b.node);
  }
  function drawRobot(r, p) {
    const e = view.ents, L = 0.47 * e, Wd = 0.2 * e, hx = r.hx, hy = r.hy;
    const x0 = p.x - (hx ? L : Wd), x1 = p.x + (hx ? L : Wd), y0 = p.y - (hy ? L : Wd), y1 = p.y + (hy ? L : Wd);
    quad([iso(x0 - 0.05, y0 - 0.05, p.f, 0.3), iso(x1 + 0.05, y0 - 0.05, p.f, 0.3), iso(x1 + 0.05, y1 + 0.05, p.f, 0.3), iso(x0 - 0.05, y1 + 0.05, p.f, 0.3)], 'rgba(10,35,80,.16)');
    box(x0, y0, x1, y1, p.f, 0.6, 2.2, C.mist, C.mistD, C.mist);
    box(x0, y0, x1, y1, p.f, 2.2, 4.4, '#FFFFFF', '#D9DDE3', '#E9EBEE');
    const n = 0.2;                                      // dark visor on the leading end
    const vx0 = hx > 0 ? x1 - n : x0, vx1 = hx < 0 ? x0 + n : x1, vy0 = hy > 0 ? y1 - n : y0, vy1 = hy < 0 ? y0 + n : y1;
    box(hx ? vx0 : x0, hy ? vy0 : y0, hx ? vx1 : x1, hy ? vy1 : y1, p.f, 2.2, 4.6, C.graphite, '#2C323C', '#353B46');
  }
  function drawBed(b, p, now) {
    const j = b.job, age = (now - b.born) / 1000, pop = Math.min(1, age / 0.35), s = (1 - Math.pow(1 - pop, 3)) * view.ents;
    let al = 1; if (b.gone) al = Math.max(0, Math.min(1, (b.gone - now) / 600));
    const moving = j.state === 'carry', r = j.robot, hx = moving ? r.hx : 1, hy = moving ? r.hy : 0;
    const L = 0.56 * s, Wd = 0.31 * s, x0 = p.x - (hx ? L : Wd), x1 = p.x + (hx ? L : Wd), y0 = p.y - (hy ? L : Wd), y1 = p.y + (hy ? L : Wd);
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * al;
    if (j.state === 'ask' || j.state === 'decide') {     // the request ping
      const t = (age % 1.4) / 1.4, rr = 0.5 + t * 1.3;
      ctx.beginPath(); for (let k = 0; k <= 40; k++) { const an = (k / 40) * Math.PI * 2, q = iso(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr, p.f, 0.5); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
      ctx.strokeStyle = j.urgent ? `rgba(211,38,43,${0.8 * (1 - t)})` : `rgba(34,117,209,${0.8 * (1 - t)})`; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
    }
    if (!moving) quad([iso(x0, y0, p.f, 0.3), iso(x1, y0, p.f, 0.3), iso(x1, y1, p.f, 0.3), iso(x0, y1, p.f, 0.3)], 'rgba(10,35,80,.13)');
    const edge = j.urgent ? C.red : C.mistD;
    box(x0, y0, x1, y1, p.f, 6.5, 9.5, '#FFFFFF', '#CDD6E2', '#E1E6ED', edge);
    const px0 = hx > 0 ? x1 - 0.26 * s : hx < 0 ? x0 + 0.04 : x0 + 0.05, px1 = hx > 0 ? x1 - 0.04 : hx < 0 ? x0 + 0.26 * s : x1 - 0.05;
    const py0 = hy > 0 ? y1 - 0.26 * s : hy < 0 ? y0 + 0.04 : y0 + 0.05, py1 = hy > 0 ? y1 - 0.04 : hy < 0 ? y0 + 0.26 * s : y1 - 0.05;
    quad([iso(px0, py0, p.f, 9.8), iso(px1, py0, p.f, 9.8), iso(px1, py1, p.f, 9.8), iso(px0, py1, p.f, 9.8)], j.urgent ? '#F2B8BA' : '#C9D8EA');
    ctx.globalAlpha = ga;
  }
  function polyline(nodes, col, lw, dash, prog) {
    const pts = nodes.map((n) => { const c = typeof n === 'number' ? cell(n) : n; return iso(c.x, c.y, c.f, 1); });
    const n = prog == null ? pts.length : Math.max(2, Math.ceil(pts.length * prog));
    ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = col; ctx.lineWidth = lw * dpr; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash((dash || []).map((d) => d * dpr)); ctx.stroke(); ctx.setLineDash([]);
  }
  function drawRoutes(now) {
    jobs.forEach((j) => {
      if (!j.plan) return; const isF = j === featured, col = j.urgent ? C.red : C.blue;
      const p = j.plan.path, i0 = Math.max(0, tick - p[0].t), rest = p.slice(Math.max(i0, j.plan.carryFrom - p[0].t)).map(entryPos);
      if (j.state === 'decide') {
        const k = Math.min(1, (now - j.decidedAt) / 1100);
        if (isF && j.alts) j.alts.forEach((a, i) => { if (a && i !== j.plan.lift) { ctx.globalAlpha = 0.9 * Math.min(1, k * 3); polyline(a.nodes, C.mist, 1.2, [3, 4], Math.min(1, k * 1.6)); } });
        ctx.globalAlpha = isF ? 1 : 0.35; polyline(rest, col, isF ? 2.4 : 1.2, null, Math.max(0, k * 1.5 - 0.5));
      } else if (rest.length > 1) { const r = robotPos(j.robot); if (j.state === 'carry') rest[0] = r; ctx.globalAlpha = isF ? 0.95 : 0.3; polyline(rest, col, isF ? 2.2 : 1.1); }
      ctx.globalAlpha = 1;
    });
  }

  /* ---------- labels over the canvas ---------- */
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; labels.appendChild(d); return d; };
  const floorLab = ['<b>1F</b>Emergency · Imaging · OR', '<b>2F</b>Wards', '<b>3F</b>Wards'].map((h) => el('lab floor', h));
  const liftLab = LIFT_X.map((_, i) => el('lab lift', 'Lift ' + 'ABCD'[i]));
  const altLab = LIFT_X.map(() => el('alt'));
  const note = document.getElementById('mapNote');      // phones: the same words under the map
  const chip = el('chip'), full = el('chip busy'); let busy = null;
  const inside = (d, x) => Math.max(6, Math.min(x, cv.clientWidth - d.offsetWidth - 8));      // keep it on the map
  const put = (d, p, dx, dy) => { d.style.transform = `translate(${p[0] / dpr + (dx || 0)}px,${p[1] / dpr + (dy || 0)}px)`; };
  function drawLabels(now) {
    floorLab.forEach((d, f) => { d.style.opacity = view.drop[f]; put(d, iso(0, H, f, 0), -8, 18); d.style.textAlign = 'right'; d.style.marginLeft = '-260px'; d.style.width = '260px'; });
    liftLab.forEach((d, i) => { d.style.opacity = view.lifts; put(d, iso(LIFT_X[i] + 0.5, 3.5, F - 1, 46 * view.lifts), -26, -36); });
    const j = featured, at = [];
    altLab.forEach((d, i) => {
      const on = j && j.state === 'decide' && j.alts && j.alts[i] && now - j.decidedAt > 250;
      d.classList.toggle('show', !!on); if (!on) return;
      const win = i === j.plan.lift, mine = j.plan.end - j.plan.carryFrom, st = j.alts[i].cost;
      d.classList.toggle('win', win);
      d.textContent = 'ABCD'[i] + (win ? ' · ' + mine * 2 + ' s · best' : st < mine ? ' · booked' : ' · ' + st * 2 + ' s');
      const fa = P.xy(j.from).f, fb = P.xy(j.to).f; at.push([d, iso(LIFT_X[i] + 0.5, 3.5, (fa + fb) / 2, 0)]);
    });
    // the lifts stand close together: spread the notes so that none covers another
    let low = -1e9; at.sort((a, b) => a[1][1] - b[1][1]).forEach(([d, p]) => { const y = Math.max(p[1] / dpr - 8, low + 25); low = y; put(d, [inside(d, p[0] / dpr + 10) * dpr, y * dpr]); });
    if (j && j.state !== 'done') {
      const b = beds.find((x) => x.job === j), p = b ? bedPos(b) : cell(j.from), s = iso(p.x, p.y, p.f, 14);
      const left = j.plan ? Math.max(0, j.plan.end - tick) * 2 : 0, L = j.plan && j.plan.lift >= 0 ? 'Lift ' + 'ABCD'[j.plan.lift] : 'same floor';
      const txt = { ask: !robots.some((r) => !r.job) ? 'All six robots are busy, this one is next' : j.urgent ? 'Emergency request' : 'Request received', decide: 'Comparing lifts, booking the route', go: j.robot ? j.robot.id + ' on its way · ' + L + ' booked' : '', carry: 'Moving · ' + L + ' · ' + left + ' simulated s left' }[j.state];
      chip.innerHTML = '<b><i></i>' + roomName(j.from) + ' → ' + roomName(j.to) + '</b>' + txt; if (note && note.innerHTML !== chip.innerHTML) note.innerHTML = chip.innerHTML;
      chip.classList.toggle('urgent', j.urgent); chip.classList.add('show'); const x = inside(chip, s[0] / dpr - 22); chip.style.setProperty('--tip', Math.max(8, Math.min(chip.offsetWidth - 18, s[0] / dpr - x - 4)) + 'px'); put(chip, [x * dpr, Math.max(s[1] - 64 * dpr, 80 * dpr)]);
    } else chip.classList.remove('show');
    if (busy && now - busy.t < 2200) {
      const c = cell(busy.n), s = iso(c.x, c.y, c.f, 14); full.innerHTML = '<b>' + roomName(busy.n) + ' is busy</b>Pick another room'; full.classList.add('show');
      const x = inside(full, s[0] / dpr - 22); full.style.setProperty('--tip', Math.max(8, Math.min(full.offsetWidth - 18, s[0] / dpr - x - 4)) + 'px'); put(full, [x * dpr, Math.max(s[1] - 64 * dpr, 80 * dpr)]);
    } else full.classList.remove('show');
  }

  /* ---------- frame ---------- */
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); view.w = cv.width; view.h = cv.height;
    const narrow = r.width < 900, bw = (W + H) * A, bh = (W + H) * B + (F - 1) * G + 60;
    const aw = r.width * (narrow ? 0.92 : 0.6), ah = r.height * (narrow ? 0.9 : 0.8);
    view.s = Math.min(aw / bw, ah / bh) * dpr;
    const cx = r.width * (narrow ? 0.5 : 0.715) * dpr, cy = r.height * (narrow ? 0.5 : 0.49) * dpr;
    view.ox = cx - ((W - H) * A / 2) * view.s; view.oy = cy - (((W + H) * B - (F - 1) * G - 50) / 2) * view.s;
  }
  let stage = '';
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (running && !document.hidden) {
      frac += dt / TICK; while (frac >= 1) { frac -= 1; step(); }
      dispatch(now);
      if (now - lastAuto > 2300 && jobs.length < 5) { lastAuto = now; autoRequest(false, false); }
      for (let i = beds.length - 1; i >= 0; i--) if (beds[i].gone && now > beds[i].gone) beds.splice(i, 1);
    }
    ctx.clearRect(0, 0, view.w, view.h);
    for (let f = 0; f < F; f++) drawFloor(f, now);
    if (view.ents > 0.5) drawRoutes(now);
    drawLabels(now);
    const st = featured ? (featured.state === 'ask' ? 'ask' : featured.state === 'decide' ? 'decide' : 'move') : 'move';
    const key = st + (featured && featured.urgent ? '!' : '');
    if (key !== stage) { stage = key; window.dispatchEvent(new CustomEvent('jindo:stage', { detail: { stage: st, urgent: !!(featured && featured.urgent) } })); }
    if (running && (tick & 3) === 0) window.dispatchEvent(new CustomEvent('jindo:stats', { detail: { done: doneCount, booked: P.bookings, block: blockCount } }));
  }
  function pick(ev) {
    const r = cv.getBoundingClientRect(), sx = (ev.clientX - r.left) * dpr, sy = (ev.clientY - r.top) * dpr;
    for (let f = F - 1; f >= 0; f--) {
      const u = (sx - view.ox) / view.s / A, v = ((sy - view.oy) / view.s + f * G) / B, gx = (u + v) / 2, gy = (v - u) / 2;
      if (gx < 0 || gx >= W || gy < 0 || gy >= H) continue;
      if (gy < 2) return P.id(Math.floor(gx / 2) * 2, 1, f); if (gy >= 5) return P.id(Math.floor(gx / 2) * 2, 5, f);
      return null;
    }
    return null;
  }
  cv.addEventListener('mousemove', (e) => { hover = running ? pick(e) : null; cv.style.cursor = hover != null ? 'pointer' : 'default'; });
  cv.addEventListener('mouseleave', () => { hover = null; });
  cv.addEventListener('click', (e) => {
    const n = pick(e); if (n == null || !running) return;
    const occ = occupied(), f = P.xy(n).f, pool = P.rooms.filter((r) => !occ.has(r) && (f === 0 ? P.xy(r).f > 0 : P.xy(r).f === 0));
    if (!pool.length || !request(n, rnd(pool), { feature: true })) { busy = { n, t: performance.now() }; }
  });
  window.addEventListener('resize', resize);
  seed(); resize(); requestAnimationFrame((t) => { last = t; frame(t); });

  window.JindoMap = {
    view, resize,
    start() { running = true; lastAuto = performance.now() - 1500; autoRequest(true, false); },
    ask() { asked++; return autoRequest(true, asked % 3 === 0); },                                   // every third one is urgent
    fast(n) { for (let i = 0; i < n; i++) { dispatch(performance.now() + 5000); step(); } },
    get stats() { return { done: doneCount, booked: P.bookings, block: blockCount, tick }; }
  };
})();
