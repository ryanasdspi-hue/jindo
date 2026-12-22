/* The money side of the Market chapter: year picker, revenue mix, JindoCloud calculator, use of funds.
   Figures come from submission/attachments/Jindo Income Statement_Updated_20261220_JindoCloud-10k-per-month.xlsx (USD). */
(function () {
  const root = document.getElementById('money'); if (!root) return;
  const $ = (s) => root.querySelector(s);
  // revenue streams per year: JindoBase robots, site kits (docking stations), JindoCloud subscriptions
  const Y = {
    2027: { robots: 6037106, kits: 305172, cloud: 212400, net: 2126285 },
    2028: { robots: 12074213, kits: 610345, cloud: 637200, net: 4481458 },
    2029: { robots: 51303598, kits: 2632759, cloud: 2728800, net: 22257252 },
    2030: { robots: 82604198, kits: 4321739, cloud: 6698400, net: 37622837 },
    2031: { robots: 132504122, kits: 8884183, cloud: 22808400, net: 74484129 },
  };
  const S = [['robots', 'JindoBase robots'], ['kits', 'Site kits'], ['cloud', 'JindoCloud']];
  const years = Object.keys(Y), tot = (y) => Y[y].robots + Y[y].kits + Y[y].cloud, max = tot(2031);
  const m = (v) => v >= 1e6 ? 'US$' + (v / 1e6).toFixed(v >= 1e8 ? 1 : 2).replace(/\.?0+$/, '') + 'M' : 'US$' + Math.round(v / 1e3) + 'k';

  const bar = $('.mo-years'), chart = $('.mo-chart');
  chart.innerHTML = years.map((y) => `<button class="col" data-y="${y}" tabindex="-1"><span class="stack" style="height:${(tot(y) / max * 100).toFixed(1)}%">${S.map(([k]) => `<i class="${k}" style="flex:${Y[y][k]}"></i>`).join('')}</span><span class="net" style="bottom:${(Y[y].net / max * 100).toFixed(1)}%"></span><em>${y}</em></button>`).join('') +
    `<div class="key">${S.map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join('')}<span><i class="netk"></i>Net profit</span></div>`;
  bar.innerHTML = years.map((y) => `<button role="tab" data-y="${y}">${y}</button>`).join('');

  let shown = null;
  function pick(y) {
    if (y === shown) return; shown = y;
    root.querySelectorAll('[data-y]').forEach((b) => { const on = b.dataset.y === y; b.classList.toggle('on', on); if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', on); });
    const d = Y[y], t = tot(y);
    $('[data-k="rev"]').textContent = m(t);
    $('[data-k="net"]').textContent = m(d.net);
    $('[data-k="mar"]').textContent = Math.round(d.net / t * 100) + '%';
    $('.mo-mix').innerHTML = S.map(([k, n]) => `<li><i class="${k}"></i><span>${n}</span><b>${m(d[k])}</b><small>${Math.round(d[k] / t * 100)}%</small></li>`).join('');
  }
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-y]'); if (b) pick(b.dataset.y); });
  bar.addEventListener('keydown', (e) => {
    const i = years.indexOf(shown) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    if (i >= 0 && i < years.length && years[i] !== shown) { pick(years[i]); bar.querySelector(`[data-y="${years[i]}"]`).focus(); }
  });
  pick('2027');

  // JindoCloud: US$10,000 per hospital per month
  const h = $('#mo-h'), hn = $('#mo-hn'), hv = $('#mo-hv');
  const calc = () => { const n = +h.value; hn.textContent = n; hv.textContent = m(n * 120000); h.style.setProperty('--p', ((n - 1) / 59 * 100) + '%'); };
  h.addEventListener('input', calc); calc();

  // use of funds: half of the average first two years' total cost
  const F = [['kits', 51, 'Robots and site kits', 'Building JindoBase units and docking kits for the first hospitals.'],
    ['mkt', 43, 'Marketing and agencies', 'Hospital sales through agencies, paid as a share of revenue.'],
    ['rd', 6, 'R&D, salaries and rent', 'A small team: five engineers in R&D, six staff, one office.']];
  const fw = $('.mo-funds'), fd = $('.mo-fd');
  fw.innerHTML = F.map(([k, p, t]) => `<button role="listitem" class="${k}" style="flex:${p}" data-f="${k}"><b>${p}%</b><span>${t}</span></button>`).join('');
  const fpick = (k) => { const f = F.find((x) => x[0] === k); fw.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.f === k)); fd.innerHTML = `<b>${f[2]} · about ${m(6474875 * f[1] / 100)}.</b> ${f[3]}`; };
  fw.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) fpick(b.dataset.f); });
  fw.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-f]'); if (b) fpick(b.dataset.f); });
  fpick('kits');
})();
