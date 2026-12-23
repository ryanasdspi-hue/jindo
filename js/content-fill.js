/* Puts the entries of js/content.js on the page. Runs before the other scripts. */
(() => {
  const C = window.JINDO_CONTENT || {}, $ = (s, r = document) => r.querySelector(s);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const newTab = (a, href) => { a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };

  /* documents */
  const docs = (C.documents || []).filter((d) => d.file), box = $('#docs');
  if (box && docs.length) {
    const list = $('.docs__list', box);
    for (const d of docs) {
      const a = newTab(el('a', '', 'docs__item'), d.file);
      a.append(el('strong', d.name), el('span', d.note), el('i', '↗')); a.lastChild.setAttribute('aria-hidden', 'true');
      list.append(a);
    }
    box.hidden = false;
  }

  /* team */
  const team = $('.crew');
  if (team) {
    const addBio = (li, bio) => { if (bio) li.append(el('p', bio)); };
    const ph = C.photos || {};
    const photo = (src, alt, w, h) => { const im = Object.assign(el('img'), { alt, width: w, height: h, decoding: 'async', loading: 'lazy' }); if (src) im.src = src; return im; };
    if (ph.group) {
      const f = el('figure', '', 'crew-photo rv'), g = photo(ph.group, 'The five students of the JindoMed team in white lab coats.', 2560, 1440);
      if (ph.groupSmall) { g.srcset = `${ph.groupSmall} 1280w, ${ph.group} 2560w`; g.sizes = '100vw'; }
      f.append(g);
      if ((ph.order || []).length) f.append(el('figcaption', 'From left: ' + ph.order.join(', ')));
      team.before(f);
    }
    const all = [...team.children].every((li) => ph[li.dataset.name]);
    if (all) { team.classList.add('has-photos'); for (const li of team.children) { const src = ph[li.dataset.name], im = photo('', `${li.dataset.name}, ${$('span', li).textContent}`, 880, 1100); im.sizes = '(max-width: 820px) 45vw, 18vw'; im.srcset = `${src.replace('.webp', '-s.webp')} 480w, ${src} 880w`; im.src = src; li.prepend(im); } }
    for (const li of team.children) addBio(li, (C.bios || {})[li.dataset.name]);
    const c = C.coach || {};
    if (c.name) {
      const li = el('li', '', 'crew__coach'); li.append(el('b', c.name), el('span', c.role || 'Coach')); addBio(li, c.bio);
      team.append(li); team.classList.add('has-coach');
      $('#people h2').textContent = 'Five students and a coach.';
    }
  }

  /* the film: until there is one, this section leads back to the scroll story */
  if (C.film) {
    const t = $('.film-cta .t'), h = $('h2', t), a = $('.tile', t);
    h.replaceChildren('Watch', el('br'), 'the film.'); a.replaceChildren('Play ', el('i', '→')); newTab(a, C.film);
  }

  /* contact address */
  if (C.email) {
    const p = $('#mail'); p.append(Object.assign(el('a', C.email), { href: 'mailto:' + C.email })); p.hidden = false;
  }
})();
