/* The Fortune Academy — interactions & motion (Krackerz-style) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Hero title: split into words that flip up ---------- */
  const title = $('#heroTitle');
  const words = [];
  $$('.line', title).forEach(line => {
    line.classList.add('flip-line');
    [...line.childNodes].forEach(node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span');
          w.className = 'flip-word'; w.textContent = part;
          frag.append(w); words.push(w);
        });
        node.replaceWith(frag);
      } else { node.classList.add('flip-word'); words.push(node); }
    });
  });
  const hide = el => { el.style.opacity = '0.001'; el.style.transform = 'translateY(10px) rotateX(90deg)'; };
  const fanCards = $$('.fan-card');
  if (!reduce) {
    words.forEach(hide);
    fanCards.forEach(c => { c.style.opacity = '0'; c.style.translate = '0 120px'; });
  }

  function playHero() {
    words.forEach((w, i) => {
      w.style.transition = `opacity .5s ${i * 0.07}s, transform .9s cubic-bezier(.34,1.56,.64,1) ${i * 0.07}s`;
      w.style.opacity = '1'; w.style.transform = 'none';
    });
    fanCards.forEach((c, i) => {
      c.style.transition = `opacity .6s ${0.5 + i * 0.08}s, translate 1s cubic-bezier(.34,1.4,.64,1) ${0.5 + i * 0.08}s, transform .5s cubic-bezier(.34,1.56,.64,1)`;
      c.style.opacity = '1'; c.style.translate = '0 0';
    });
    startReveals();
  }

  /* ---------- Intro loader: cream clouds burst over maroon ---------- */
  const loader = $('#loader');
  const finish = () => { document.body.classList.remove('is-loading'); playHero(); };
  if (reduce) {
    loader.remove(); finish();
  } else {
    const spots = [[10,15,46],[85,10,42],[50,85,52],[25,70,40],[78,72,46],[50,30,38],[5,90,36],[95,45,40],[40,5,34],[65,45,44]];
    spots.forEach(([x, y, d], i) => {
      const p = document.createElement('span');
      p.className = 'puff';
      p.style.cssText = `--x:${x}%;--y:${y}%;--d:${d * 2.2}vmax;--t:${0.05 + i * 0.06}s`;
      loader.prepend(p);
    });
    setTimeout(() => { loader.classList.add('done'); finish(); }, 2100);
    setTimeout(() => loader.remove(), 3000);
  }

  /* ---------- Scroll reveals ---------- */
  function startReveals() {
    const els = $$('[data-reveal]');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = el.parentElement ? [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal')) : [];
        el.style.transitionDelay = `${Math.max(0, sibs.indexOf(el)) * 0.08}s`;
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$('[data-count]');
  const countIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target, to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    const t0 = performance.now(), dur = reduce ? 1 : 1600;
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1), v = to * (1 - Math.pow(1 - p, 4));
      el.textContent = v.toFixed(dec) + el.dataset.suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick); countIO.unobserve(el);
  }), { threshold: 0.6 });
  counters.forEach(c => countIO.observe(c));

  /* ---------- Parallax on the big photo + stacked cards depth ---------- */
  const par = $$('[data-parallax]');
  const stack = $$('.stack-card');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const vh = innerHeight;
    par.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.translate = `0 ${Math.max(0, p * 50).toFixed(1)}px`;
    });
    if (innerWidth > 900) {
      stack.forEach((card, i) => {
        const next = stack[i + 1];
        if (!next) return;
        const nr = next.getBoundingClientRect(), cr = card.getBoundingClientRect();
        const overlap = Math.min(Math.max((cr.bottom - nr.top) / cr.height, 0), 1);
        card.querySelector('.stack-body').style.filter = `brightness(${1 - overlap * 0.25})`;
      });
    }
  }
  const header = $('.site-header');
  const setHeader = () => header.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', setHeader, { passive: true }); setHeader();
  if (!reduce) addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Faculty: hover a row to swap the photo ---------- */
  const rows = $$('.people li');
  rows.forEach(li => {
    const go = () => {
      rows.forEach(r => r.classList.toggle('on', r === li));
      $$('.scallop-frame img').forEach((img, i) => img.classList.toggle('off', String(i) !== li.dataset.fac));
      $('#speech').textContent = li.dataset.label;
    };
    li.addEventListener('mouseenter', go);
    li.addEventListener('click', go);
  });

  /* ---------- Draggable stickers on the board ---------- */
  const board = $('#board');
  $$('.drag', board).forEach(el => {
    let sx, sy, ox, oy, z = 10;
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('grab');
      el.style.zIndex = ++z + Date.now() % 1000;
      sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
    });
    el.addEventListener('pointermove', e => {
      if (!el.classList.contains('grab')) return;
      const b = board.getBoundingClientRect();
      const x = Math.min(Math.max(ox + e.clientX - sx, -20), b.width - el.offsetWidth + 20);
      const y = Math.min(Math.max(oy + e.clientY - sy, -20), b.height - el.offsetHeight);
      el.style.left = x + 'px'; el.style.top = y + 'px';
    });
    const drop = () => {
      el.classList.remove('grab');
      el.style.setProperty('--r', (Math.random() * 14 - 7).toFixed(1) + 'deg');
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  });

  /* ---------- Mobile menu (full screen) ---------- */
  const toggle = $('.menu-toggle'), mm = $('#mmenu');
  const setMenu = open => {
    mm.classList.toggle('open', open);
    mm.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(true));
  $('.mmenu-close').addEventListener('click', () => setMenu(false));
  $$('#mmenu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ================= v7: extra motion ================= */
  if (reduce) return;
  document.documentElement.classList.add('js-anim');
  const fine = matchMedia('(pointer:fine)').matches;

  /* Scroll progress bar */
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.append(bar);

  /* Ribbon: speed follows scroll velocity, direction follows scroll direction */
  const track = $('.ribbon-track');
  let rx = 0, dir = 1, vel = 0, lastY = scrollY;
  if (track) track.style.animation = 'none';
  (function loop() {
    const y = scrollY, dy = y - lastY; lastY = y;
    if (dy) dir = dy > 0 ? 1 : -1;
    vel += (Math.min(Math.abs(dy), 80) - vel) * 0.1;
    if (track) {
      const half = track.scrollWidth / 2;
      rx -= dir * (0.6 + vel * 0.25);
      if (rx <= -half) rx += half; if (rx > 0) rx -= half;
      track.style.transform = `translate3d(${rx}px,0,0)`;
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    requestAnimationFrame(loop);
  })();


  /* Curtain parallax: testimonials stay pinned while the faculty section slides over them */
  const testi = $('.testi'), meet = $('.meet'), tw = testi && $('.wrap', testi), tbg = testi && $('.bg', testi);
  if (testi && meet) {
    const pin = () => { testi.style.top = Math.min(0, innerHeight - testi.offsetHeight) + 'px'; };
    pin(); addEventListener('resize', pin);
    const curtain = () => {
      const r = meet.getBoundingClientRect();
      const p = Math.min(Math.max(1 - r.top / innerHeight, 0), 1);   // 0 → meet just entering, 1 → meet at top
      tw.style.transform = `translateY(${(-p * 60).toFixed(1)}px) scale(${(1 - p * 0.08).toFixed(3)})`;
      tw.style.opacity = (1 - p * 0.7).toFixed(3);
      if (tbg) tbg.style.transform = `scale(${(1 + p * 0.12).toFixed(3)})`;
      requestAnimationFrame(curtain);
    };
    requestAnimationFrame(curtain);
  }

  /* Course cards: staggered entry */
  const cio = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('cin'); cio.unobserve(en.target); }
  }), { threshold: 0.25 });
  stack.forEach(c => cio.observe(c));

  /* Hero doodles follow the mouse a little */
  const hero = $('.hero'), dd = $('.doodles');
  if (fine && hero && dd) hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    dd.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    dd.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });

})();
