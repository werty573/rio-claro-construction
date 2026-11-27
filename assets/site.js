(() => {
  const d = document, root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

  // year
  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());

  // theme (light by default, toggle persists)
  const tt = $('.theme-toggle');
  const paintTheme = () => {
    const dark = root.dataset.theme === 'dark';
    tt.innerHTML = `<i class="ph-light ${dark ? 'ph-sun' : 'ph-moon'}" aria-hidden="true"></i>`;
    tt.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    $('meta[name="theme-color"]').content = dark ? '#0F1514' : '#EEF1F0';
  };
  paintTheme();
  tt.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('rcc-theme', root.dataset.theme); } catch (e) {}
    paintTheme();
  });

  // menu
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open'))); d.body.style.overflow = 'hidden'; }
    else { menu.classList.remove('is-open'); d.body.style.overflow = ''; setTimeout(() => { if (burger.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, 350); }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setMenu(false); });

  // reveal
  const rv = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(e => io.observe(e));
  }

  // accordion
  const acc = $('[data-acc]');
  if (acc) {
    const items = $$('.acc', acc);
    const open = (el) => items.forEach(i => i.classList.toggle('is-open', i === el));
    items.forEach(i => { i.addEventListener('mouseenter', () => open(i)); i.addEventListener('focus', () => open(i)); });
  }

  // scrub statement: split words
  const scrub = $('[data-scrub]');
  if (scrub) {
    const walk = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(d.createTextNode(t));
            else { const s = d.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        }
      });
    };
    walk(scrub);
  }

  // GSAP: panorama scale + scrubbed words (degrades to static)
  const startGsap = () => {
    if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.add('no-gsap'); return; }
    gsap.registerPlugin(ScrollTrigger);
    const pano = $('.hero-pano');
    if (pano) gsap.fromTo(pano, { scale: .9 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.hero-pano-wrap', start: 'top 85%', end: 'bottom 60%', scrub: .6 } });
    if (scrub) gsap.to($$('.w', scrub), { opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: scrub, start: 'top 80%', end: 'bottom 45%', scrub: .5 } });
  };
  if (d.readyState === 'complete') startGsap(); else addEventListener('load', startGsap);

  // project filters
  const chips = $$('.chip[data-f]');
  if (chips.length) {
    chips.forEach(c => c.addEventListener('click', () => {
      chips.forEach(x => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', x === c); });
      let n = 0;
      $$('.g-item').forEach(g => { const show = c.dataset.f === 'all' || g.dataset.c === c.dataset.f; g.hidden = !show; if (show) { n++; g.classList.add('in'); } });
      $('.empty').hidden = n > 0;
    }));
  }

  // quote stepper
  const form = $('.q-form');
  if (form) {
    const steps = $$('.q-step', form), inds = $$('[data-step-ind]'), bar = $('.q-bar span');
    const back = $('.q-back', form), next = $('.q-next', form), nav = $('.q-nav', form), done = $('.q-done', form);
    let cur = 0;
    const pre = new URLSearchParams(location.search).get('service');
    if (pre) { const r = form.querySelector(`input[name="service"][value="${pre}"]`); if (r) r.checked = true; }
    const val = (n) => { const els = form.elements[n]; if (!els) return ''; if (els instanceof RadioNodeList) return els.value; return els.value.trim(); };
    const showErr = (n, bad) => { const e = form.querySelector(`[data-err="${n}"]`); if (e) e.hidden = !bad; const f = form.elements[n]; if (f && !(f instanceof RadioNodeList)) f.classList.toggle('is-bad', bad); return bad; };
    const rules = [
      () => [showErr('service', !val('service'))],
      () => [showErr('ptype', !val('ptype')), showErr('stage', !val('stage'))],
      () => [showErr('loc', !val('loc')), showErr('when', !val('when'))],
      () => [showErr('name', !val('name')), showErr('phone', val('phone').replace(/\D/g, '').length < 7), showErr('email', !!val('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val('email')))],
    ];
    const go = (i) => {
      cur = i;
      steps.forEach((s, k) => { s.hidden = k !== i; s.classList.toggle('is-on', k === i); });
      inds.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
      bar.style.width = ((i + 1) / steps.length * 100) + '%';
      back.hidden = i === 0;
      next.querySelector('span').textContent = i === steps.length - 1 ? 'Review request' : 'Continue';
      const top = form.getBoundingClientRect().top + scrollY - 110;
      if (scrollY > top) scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    };
    form.addEventListener('change', e => { if (e.target.name) showErr(e.target.name, false); });
    back.addEventListener('click', () => go(cur - 1));
    next.addEventListener('click', () => {
      if (rules[cur]().some(Boolean)) { const f = form.querySelector('.err:not([hidden])'); if (f) f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
      if (cur < steps.length - 1) return go(cur + 1);
      // finish
      const label = (n) => { const r = form.querySelector(`input[name="${n}"]:checked`); if (!r) return ''; const l = r.closest('label'); return (l.querySelector('strong') || l.querySelector('span')).textContent; };
      const now = new Date();
      const ref = 'RCC-' + String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + '-' + Math.floor(100 + Math.random() * 900);
      const rows = [
        ['Service', label('service')], ['Property type', val('ptype')], ['Stage', val('stage')], ['Description', val('desc')],
        ['Site location', val('loc')], ['Start', val('when')], ['Budget', val('budget') || 'Prefer not to say'],
        ['Name', val('name')], ['Company', val('company')], ['Phone', val('phone')], ['Email', val('email')],
      ].filter(r => r[1]);
      $('[data-ref]', done).textContent = ref;
      const dl = $('.summary', done); dl.innerHTML = '';
      rows.forEach(([k, v]) => { const w = d.createElement('div'); const dt = d.createElement('dt'); dt.textContent = k; const dd = d.createElement('dd'); dd.textContent = v; w.append(dt, dd); dl.append(w); });
      const body = `Quote request ${ref}\n\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n');
      $('[data-mailto]', done).href = `mailto:rioclaroconstruction@gmail.com?subject=${encodeURIComponent('Quote request ' + ref)}&body=${encodeURIComponent(body)}`;
      steps.forEach(s => s.hidden = true); nav.hidden = true; done.hidden = false;
      inds.forEach(s => { s.classList.remove('is-on'); s.classList.add('is-done'); }); bar.style.width = '100%';
      done.focus({ preventScroll: true });
      scrollTo({ top: form.getBoundingClientRect().top + scrollY - 110, behavior: reduce ? 'auto' : 'smooth' });
    });
    go(0);
    scrollTo(0, 0);
  }

  // contact quick message -> mailto
  const mf = $('.msg-form');
  if (mf) mf.addEventListener('submit', e => {
    e.preventDefault();
    const n = mf.elements.name.value.trim(), m = mf.elements.msg.value.trim();
    const bad = (k, b) => { mf.querySelector(`[data-err="${k}"]`).hidden = !b; mf.elements[k].classList.toggle('is-bad', b); return b; };
    if ([bad('name', !n), bad('msg', !m)].some(Boolean)) return;
    location.href = `mailto:rioclaroconstruction@gmail.com?subject=${encodeURIComponent('Website message from ' + n)}&body=${encodeURIComponent(m + '\n\n' + n)}`;
  });
})();
