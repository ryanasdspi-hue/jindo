/* The money side of the Market chapter: year picker, revenue mix, JindoCloud calculator, use of funds.
   Figures come from Jindo Income Statement_Updated_20261220.xlsx, Sheet1 (USD). Cells: robots J40:N42, site packages J35:N37, cloud J45:N47, net B26:F26.
   The JindoCloud fee is the billed value (R20) and a model assumption. Net profit uses the model's own tax row (24). */
(function () {
  const root = document.getElementById('money'); if (!root) return;
  const $ = (s) => root.querySelector(s);
  // revenue streams per year: JindoBase robots, site packages (station equipment), JindoCloud subscriptions
  const Y = {
    2027: { robots: 6037106, kits: 305172, cloud: 18045, net: 1986349 },
    2028: { robots: 12074213, kits: 610345, cloud: 54135, net: 4082641 },
    2029: { robots: 51303598, kits: 2632759, cloud: 231832, net: 20447498 },
    2030: { robots: 82604198, kits: 4321739, cloud: 569079, net: 33184169 },
    2031: { robots: 132504123, kits: 8884183, cloud: 1937745, net: 58495542 },
  };
  const S = [['robots', 'JindoBase robots'], ['kits', 'Site packages'], ['cloud', 'JindoCloud']];
  const years = Object.keys(Y), tot = (y) => Y[y].robots + Y[y].kits + Y[y].cloud, max = tot(2031);
  const m = (v) => v >= 1e6 ? 'US$' + (v / 1e6).toFixed(v >= 1e8 ? 1 : 2).replace(/\.?0+$/, '') + 'M' : 'US$' + Math.round(v / 1e3) + 'k';

  const bar = $('.mo-years'), chart = $('.mo-chart');
  chart.innerHTML = years.map((y) => `<button class="col" data-y="${y}" tabindex="-1"><span class="stack" style="height:${(tot(y) / max * 100).toFixed(1)}%">${S.map(([k]) => `<i class="${k}" style="flex:${Y[y][k]}"></i>`).join('')}</span><span class="net" style="bottom:${(Y[y].net / max * 100).toFixed(1)}%"></span><em>${y}</em></button>`).join('') +
    `<div class="key">${S.map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join('')}<span><i class="netk"></i>Projected net profit</span></div>`;
  bar.innerHTML = years.map((y) => `<button role="tab" data-y="${y}">${y}</button>`).join('');

  let shown = null;
  function pick(y) {
    if (y === shown) return; shown = y;
    root.querySelectorAll('[data-y]').forEach((b) => { const on = b.dataset.y === y; b.classList.toggle('on', on); if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', on); });
    const d = Y[y], t = tot(y);
    $('[data-k="rev"]').textContent = m(t);
    $('[data-k="net"]').textContent = m(d.net);
    $('[data-k="mar"]').textContent = Math.round(d.net / t * 100) + '%';
    $('.mo-mix').innerHTML = S.map(([k, n]) => `<li><i class="${k}"></i><span>${n}</span><b>${m(d[k])}</b><small>${d[k] / t < .01 ? '&lt;1' : Math.round(d[k] / t * 100)}%</small></li>`).join('');
  }
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-y]'); if (b) pick(b.dataset.y); });
  bar.addEventListener('keydown', (e) => {
    const i = years.indexOf(shown) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    if (i >= 0 && i < years.length && years[i] !== shown) { pick(years[i]); bar.querySelector(`[data-y="${years[i]}"]`).focus(); }
  });
  pick('2027');

  // JindoCloud: US$10,195 per hospital per year (R20) is a model assumption, not a quoted price
  const h = $('#mo-h'), hn = $('#mo-hn'), hv = $('#mo-hv');
  const calc = () => { const n = +h.value; hn.textContent = n; hn.nextSibling.textContent = n === 1 ? ' hospital' : ' hospitals'; hv.textContent = m(n * 10194.9); h.style.setProperty('--p', ((n - 1) / 59 * 100) + '%'); };
  h.addEventListener('input', calc); calc();

  // use of funds: shares of the ask, which is the average total cost of 2027 and 2028 (B48)
  const F = [['kits', 52, 'Robots and site packages', 'Building JindoBase units and preparing the site packages for the first hospitals.', 3305143],
    ['mkt', 45, 'Selling and administration', 'Hospital sales through agencies, paid as a share of revenue, plus six staff and one office.', 2850999],
    ['rd', 3, 'R&D', 'Salaries of five engineers.', 209895]];
  const fw = $('.mo-funds'), fd = $('.mo-fd');
  fw.innerHTML = F.map(([k, p, t]) => `<button role="listitem" class="${k}" style="flex:${p}" data-f="${k}"><b>${p}%</b></button>`).join('');
  const fpick = (k) => { const f = F.find((x) => x[0] === k); fw.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.f === k)); fd.innerHTML = `<b>${f[2]}.</b> ${f[3]}`; };
  const lg = document.createElement('ul'); lg.className = 'mo-lg'; lg.innerHTML = F.map(([k, p, t, , v]) => `<li><i class="${k}"></i><span>${t}</span><b>${m(v)}</b></li>`).join(''); fw.after(lg);
  fw.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) fpick(b.dataset.f); });
  fw.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-f]'); if (b) fpick(b.dataset.f); });
  fpick('kits');
})();
