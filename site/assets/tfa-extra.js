/* The Fortune Academy — extra features
   Saved courses (wishlist), course compare, share, exit survey, dark mode,
   bigger text, Google rating badge, learning-path animation, AI chat support. */
(() => {
  const T = window.TFA; if (!T) return;
  const { CONFIG, NAMES, LEARN, course, openModal, closeModal, goDemo, waLink, btnHTML, modal, mbody } = T;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IDS = Object.keys(NAMES);
  const SHORT = { spoken: 'c-spoken', it: 'c-it', corporate: 'c-corporate', ev: 'c-ev', personality: 'c-personality', school: 'c-school' };
  const idByName = name => IDS.find(id => NAMES[id] === name);
  const ICON = id => `<svg><use href="#${id}"/></svg>`;

  /* ---------- Toast ---------- */
  const toastEl = $('.toast'); let toastT;
  const toast = msg => {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };

  /* ---------- Google rating badge ---------- */
  const g = CONFIG.google || {};
  const stars = r => { const n = Math.round(parseFloat(r) * 2) / 2; let h = ''; for (let i = 1; i <= 5; i++) h += `<i class="${n >= i ? 'f' : n >= i - .5 ? 'h' : ''}">★</i>`; return h; };
  $$('[data-gbadge]').forEach(a => {
    a.href = g.url || '#';
    a.innerHTML = g.rating
      ? `${ICON('i-google')}<span class="gb-txt"><b>${esc(g.rating)}</b><span class="gb-stars">${stars(g.rating)}</span><small>${g.count ? esc(g.count) + ' reviews on Google' : 'on Google'}</small></span>`
      : `${ICON('i-google')}<span class="gb-txt"><span class="gb-stars">${stars(5)}</span><small>Read our reviews on Google</small></span>`;
  });

  /* ---------- Dark mode + bigger text ---------- */
  const root = document.documentElement;
  const themeBtns = $$('[data-theme-toggle]'), textBtns = $$('[data-bigtext-toggle]');
  const syncA11y = () => {
    const dark = root.classList.contains('dark'), big = root.classList.contains('bigtext');
    themeBtns.forEach(b => { b.setAttribute('aria-pressed', dark); b.setAttribute('aria-label', dark ? 'Light mode' : 'Dark mode'); });
    textBtns.forEach(b => { b.setAttribute('aria-pressed', big); b.setAttribute('aria-label', big ? 'Normal text size' : 'Bigger text'); });
    const meta = $('meta[name="theme-color"]'); if (meta) meta.content = dark ? '#150c1b' : '#7b2d8e';
  };
  themeBtns.forEach(b => b.addEventListener('click', () => {
    root.classList.add('theme-anim');
    const on = root.classList.toggle('dark');
    try { localStorage.setItem('tfa_theme', on ? 'dark' : 'light'); } catch (_) {}
    syncA11y(); toast(on ? 'Dark mode on' : 'Light mode on');
    setTimeout(() => root.classList.remove('theme-anim'), 500);
  }));
  textBtns.forEach(b => b.addEventListener('click', () => {
    const on = root.classList.toggle('bigtext');
    try { localStorage.setItem('tfa_bigtext', on ? '1' : '0'); } catch (_) {}
    syncA11y(); toast(on ? 'Bigger text on' : 'Normal text size');
    dispatchEvent(new Event('resize'));
  }));
  syncA11y();

  /* ---------- Saved courses (wishlist) ---------- */
  let saved = store.get('tfa_saved', []).filter(id => NAMES[id]);
  const isSaved = id => saved.includes(id);
  const syncSaved = () => {
    $$('[data-save]').forEach(b => {
      const on = isSaved(b.dataset.save);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? `Remove ${NAMES[b.dataset.save]} from saved` : `Save ${NAMES[b.dataset.save]} for later`);
    });
    $$('.saved-count').forEach(c => { c.textContent = saved.length; c.hidden = !saved.length; });
  };
  const toggleSave = id => {
    saved = isSaved(id) ? saved.filter(x => x !== id) : [...saved, id];
    store.set('tfa_saved', saved); syncSaved();
    toast(isSaved(id) ? `♥ ${NAMES[id]} saved for later` : `Removed ${NAMES[id]}`);
    $$('.saved-count').forEach(c => { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); });
  };
  const savedHTML = () => saved.length ? `
    <div class="xp">
      <span class="c-num">SAVED FOR LATER</span>
      <h3 class="display" id="modalTitle">YOUR <span class="s">saved</span> COURSES</h3>
      <ul class="sv-list">${saved.map(id => { const c = course(id); return `
        <li><img src="${c.img}" alt=""><div><b>${c.name}</b><small>All Levels · Free · Online &amp; Offline</small></div>
          <button class="btn-ghost dark sm" data-details-open="${id}">DETAILS</button>
          <button class="icon-btn" data-unsave="${id}" aria-label="Remove ${c.name}">${ICON('i-x')}</button></li>`; }).join('')}</ul>
      <div class="cd-actions">
        <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`Hi TFA, I am interested in these courses:\n${saved.map(id => '• ' + NAMES[id]).join('\n')}\nPlease share details.`)}"><span class="roll"><span>SEND LIST ON WHATSAPP</span><span>SEND LIST ON WHATSAPP</span></span><span class="bi">${ICON('i-wa')}</span></a>
        ${saved.length > 1 ? `<button class="btn-ghost dark" data-compare-these>COMPARE THESE</button>` : ''}
      </div>
    </div>` : `
    <div class="xp xp-empty">
      <img src="/assets/img/mascot-face.webp" alt="">
      <h3 class="display" id="modalTitle">NOTHING <span class="s">saved</span> YET</h3>
      <p>Tap the ♥ on any course to save it here for later.</p>
      <div class="cd-actions" style="justify-content:center">${btnHTML('SEE COURSES', 'href="#courses" data-close')}</div>
    </div>`;
  $$('[data-open-saved]').forEach(b => b.addEventListener('click', () => openModal(savedHTML())));

  /* ---------- Compare ---------- */
  let cmp = [];
  const tray = $('.cmp-tray'), trayItems = $('.cmp-items', tray);
  const CAT = { language: 'Language', career: 'Career skills', tech: 'Technology', school: 'School' };
  const BEST_FOR = {
    'c-spoken': 'Students, job seekers & professionals who want to speak English with confidence',
    'c-it': 'Students & job seekers who want in-demand tech skills',
    'c-corporate': 'Companies, HR teams & managers training their teams',
    'c-ev': 'Learners interested in electric vehicle technology',
    'c-personality': 'Students & professionals building confidence and leadership',
    'c-school': 'School students (CBSE / GSEB) and their parents'
  };
  const syncCmp = () => {
    $$('[data-cmp]').forEach(b => { const on = cmp.includes(b.dataset.cmp); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    trayItems.innerHTML = cmp.map(id => `<span class="cmp-pill"><img src="${course(id).img}" alt="">${NAMES[id]}<button data-cmp-x="${id}" aria-label="Remove ${NAMES[id]}">${ICON('i-x')}</button></span>`).join('')
      + (cmp.length < 3 ? `<span class="cmp-slot">+ add</span>` : '');
    $('.cmp-go', tray).disabled = cmp.length < 2;
    tray.hidden = !cmp.length;
    requestAnimationFrame(() => tray.classList.toggle('open', !!cmp.length));
    document.body.classList.toggle('cmp-on', !!cmp.length);
  };
  const toggleCmp = id => {
    if (cmp.includes(id)) cmp = cmp.filter(x => x !== id);
    else if (cmp.length >= 3) { toast('You can compare up to 3 courses'); return; }
    else cmp = [...cmp, id];
    syncCmp();
    if (cmp.length === 1) toast('Pick one more course to compare');
  };
  const compareHTML = ids => {
    const cs = ids.map(course);
    const row = (label, fn) => `<tr><th scope="row">${label}</th>${cs.map(c => `<td>${fn(c)}</td>`).join('')}</tr>`;
    return `
    <div class="xp xp-cmp">
      <span class="c-num">COURSE COMPARE</span>
      <h3 class="display" id="modalTitle">SIDE <span class="s">by</span> SIDE</h3>
      <div class="cmp-scroll"><table class="cmp-table" style="--n:${cs.length}">
        <thead><tr><td></td>${cs.map(c => `<th scope="col"><img src="${c.img}" alt=""><span>${c.name}</span></th>`).join('')}</tr></thead>
        <tbody>
          ${row('Category', c => document.getElementById(c.id).dataset.cat.split(' ').map(k => CAT[k] || k).join(', '))}
          ${row('Best for', c => BEST_FOR[c.id])}
          ${row('Level', () => 'All Levels')}
          ${row('Fee', () => '<span class="pill-free">Free</span>')}
          ${row('Mode', () => 'Online &amp; Offline')}
          ${row('Certificate', () => `${ICON('i-check')} Yes`)}
          ${row('What you\'ll learn', c => c.learn.length ? `<ul>${c.learn.map(l => `<li>${l}</li>`).join('')}</ul>` : '<em>Shared on your free demo call</em>')}
          <tr><th scope="row"></th>${cs.map(c => `<td class="cmp-act">${btnHTML('FREE DEMO', `href="#demo" data-demo="${c.name}"`)}<a class="cmp-enroll" href="${c.url}">Enroll now →</a></td>`).join('')}</tr>
        </tbody>
      </table></div>
      <p class="fine">Exact fees &amp; batch timings are shared by our team on your demo call.</p>
    </div>`;
  };
  tray.addEventListener('click', e => {
    const x = e.target.closest('[data-cmp-x]'); if (x) { toggleCmp(x.dataset.cmpX); return; }
    if (e.target.closest('.cmp-clear')) { cmp = []; syncCmp(); return; }
    if (e.target.closest('.cmp-go') && cmp.length > 1) openModal(compareHTML(cmp));
  });

  /* ---------- Share ---------- */
  const shareUrl = id => `${location.origin}${location.pathname}#${id}`;
  const shareHTML = id => {
    const c = course(id), url = shareUrl(id), text = `Check out the ${c.name} course at The Fortune Academy: ${url}`;
    return `
    <div class="xp xp-share">
      <span class="c-num">SHARE COURSE</span>
      <h3 class="display" id="modalTitle">SHARE <span class="s">with a friend</span></h3>
      <div class="sh-card"><img src="${c.img}" alt=""><div><b>${c.name}</b><small>${url}</small></div></div>
      <div class="sh-opts">
        <a class="sh wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">${ICON('i-wa')}WhatsApp</a>
        <a class="sh fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.5V11H7v4h3v9h4v-9h3l1-4h-4V8.8c0-.5.3-.8 1-.8z"/></svg>Facebook</a>
        <a class="sh in" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm5 6h3.8v1.7c.6-1 1.9-2 3.9-2 4 0 4.3 2.6 4.3 6V21h-4v-5.5c0-1.4 0-3.2-2-3.2s-2.2 1.5-2.2 3.1V21H11z"/></svg>LinkedIn</a>
        <button class="sh cp" data-copy="${esc(url)}">${ICON('i-copy')}Copy link</button>
      </div>
    </div>`;
  };
  const share = async id => {
    const c = course(id);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { await navigator.share({ title: `${c.name} · The Fortune Academy`, text: `Check out the ${c.name} course at The Fortune Academy`, url: shareUrl(id) }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    openModal(shareHTML(id));
  };
  const copy = async txt => {
    try { await navigator.clipboard.writeText(txt); }
    catch (_) { const t = document.createElement('textarea'); t.value = txt; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast('Link copied ✓');
  };

  /* Card tools: save / compare / share on every course card */
  $$('.stack-card').forEach(card => {
    const id = card.id, num = $('.c-num', card);
    const top = document.createElement('div'); top.className = 'c-top';
    num.replaceWith(top); top.append(num);
    top.insertAdjacentHTML('beforeend', `<div class="card-tools">
      <button class="ct" data-save="${id}" aria-pressed="false">${ICON('i-heart')}</button>
      <button class="ct" data-cmp="${id}" aria-pressed="false" aria-label="Compare ${NAMES[id]}">${ICON('i-compare')}<span>Compare</span></button>
      <button class="ct" data-share="${id}" aria-label="Share ${NAMES[id]}">${ICON('i-share')}</button>
    </div>`);
  });

  /* One click handler for all the new buttons (cards, modal, tray) */
  document.addEventListener('click', e => {
    const t = e.target;
    const sv = t.closest('[data-save]'); if (sv) { toggleSave(sv.dataset.save); return; }
    const cm = t.closest('[data-cmp]'); if (cm) { toggleCmp(cm.dataset.cmp); return; }
    const sh = t.closest('[data-share]'); if (sh) { share(sh.dataset.share); return; }
    const cp = t.closest('[data-copy]'); if (cp) { copy(cp.dataset.copy); return; }
    const un = t.closest('[data-unsave]'); if (un) { toggleSave(un.dataset.unsave); mbody.innerHTML = savedHTML(); return; }
    if (t.closest('[data-compare-these]')) { cmp = saved.slice(0, 3); syncCmp(); mbody.innerHTML = compareHTML(cmp); return; }
  });

  /* Course details popup: add save/share + turn "what you'll learn" into a learning path */
  new MutationObserver(() => {
    const cd = $('.cd', mbody); if (!cd || cd.dataset.x) return;
    cd.dataset.x = 1;
    const demo = $('[data-demo]', cd), id = demo && idByName(demo.dataset.demo); if (!id) return;
    $('.cd-copy .c-num', cd).insertAdjacentHTML('afterend', `<div class="card-tools in-modal">
      <button class="ct" data-save="${id}">${ICON('i-heart')}<span>Save</span></button>
      <button class="ct" data-share="${id}">${ICON('i-share')}<span>Share</span></button></div>`);
    const h4 = $('h4', cd), ul = $('.learn', cd);
    if (h4 && ul) { h4.textContent = 'YOUR LEARNING PATH'; ul.classList.add('path'); ul.querySelectorAll('li').forEach((li, i) => { li.style.setProperty('--i', i); li.insertAdjacentHTML('afterbegin', `<em>${i + 1}</em>`); }); }
    syncSaved();
  }).observe(mbody, { childList: true });

  syncSaved(); syncCmp();

  /* Shared link (#c-spoken etc.): open that course once the intro has played */
  const openFromHash = () => {
    const id = location.hash.slice(1);
    if (NAMES[id]) setTimeout(() => { const b = $(`[data-details="${id}"]`); if (b) b.click(); }, document.body.classList.contains('is-loading') ? 2400 : 300);
  };
  openFromHash(); addEventListener('hashchange', openFromHash);

  /* ---------- Learning path: a curvy road that draws itself as you scroll ---------- */
  const rm = $('.roadmap'), steps = $$('.rm-step');
  if (rm) {
    const list = $('.rm-steps', rm), svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'rm-road'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><linearGradient id="rmGrad" x1="0" x2="1"><stop offset="0" stop-color="#ff8a2b"/><stop offset="1" stop-color="#ff4f5e"/></linearGradient></defs><path class="road"/><path class="bg"/><path class="fg"/>';
    list.prepend(svg);
    const bg = $('.bg', svg), fg = $('.fg', svg), road = $('.road', svg);
    const bus = document.createElement('img'); bus.className = 'rm-bus'; bus.src = '/assets/img/st-bus.webp'; bus.alt = ''; list.append(bus);
    let len = 0;
    const build = () => {
      const lr = list.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${lr.width} ${lr.height}`);
      const pts = steps.map(st => { const r = $('i', st).getBoundingClientRect(); return [r.left - lr.left + r.width / 2, r.top - lr.top + r.height / 2]; });
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
        if (Math.abs(y1 - y0) < 20) {                                   // same row: gentle wave
          const wave = (k % 2 ? -1 : 1) * 26;
          d += ` C${x0 + (x1 - x0) / 3},${y0 + wave} ${x0 + (x1 - x0) * 2 / 3},${y1 - wave} ${x1},${y1}`;
        } else {                                                        // row change: round U-turn on the outside
          const dir = x0 > lr.width / 2 ? 1 : -1;
          const sec = rm.getBoundingClientRect(), cw = $('.rm-card', steps[k - 1]).offsetWidth;
          const room = dir > 0 ? sec.right - (lr.left + x0) : (lr.left + x0) - sec.left;   // space to the screen edge
          const reach = Math.min(cw / 2 + 34, room - 8);                                  // go round the card, stay on screen
          const c = reach / .75;                                                          // a cubic bulges ~75% of its control offset
          d += ` C${x0 + dir * c},${y0} ${x1 + dir * c},${y1} ${x1},${y1}`;
        }
      }
      bg.setAttribute('d', d); fg.setAttribute('d', d); road.setAttribute('d', d);
      len = fg.getTotalLength();
      fg.style.strokeDasharray = len;
      draw();
    };
    const draw = () => {
      const r = list.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * .75 - r.top) / r.height, 0), 1);
      fg.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
      // the school bus drives along the road
      const at = Math.max(1, len * p), pt = fg.getPointAtLength(at), pr = fg.getPointAtLength(Math.max(0, at - 6));
      const dx = pt.x - pr.x, dy = pt.y - pr.y, left = dx < -0.5;
      let ang = Math.atan2(dy, Math.abs(dx) || 0.001) * 180 / Math.PI; ang = Math.max(-28, Math.min(28, ang));
      bus.style.transform = `translate(${pt.x}px,${pt.y}px) translate(-50%,-78%) ${left ? 'scaleX(-1)' : ''} rotate(${left ? -ang : ang}deg)`;
      bus.classList.toggle('show', p > 0.01 && p < 0.995);
      steps.forEach((st, k) => st.classList.toggle('passed', p >= k / (steps.length - 1) - 0.02));
    };
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } }), { threshold: .35 });
    steps.forEach(st => io.observe(st));
    addEventListener('scroll', draw, { passive: true });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
    if (document.fonts) document.fonts.ready.then(build);
    build(); setTimeout(build, 2500);
  }

  /* ---------- Testimonials: auto-scroll + scroll by hand (drag / swipe) ---------- */
  const fRow = $('.flowers-row'), fTrack = fRow && $('.flowers-track', fRow);
  if (fRow && fTrack) {
    fRow.classList.add('manual');
    const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hold = false, until = 0, x = 0;
    const half = () => fTrack.scrollWidth / 2;
    const wrap = () => { const h = half(); if (fRow.scrollLeft >= h) fRow.scrollLeft -= h; else if (fRow.scrollLeft <= 0) fRow.scrollLeft += h; };
    const pause = ms => { until = performance.now() + ms; };
    (function tick(t) {
      if (!reduceM && !hold && t > until) { x += .6; const h = half(); if (x >= h) x -= h; fRow.scrollLeft = x; } else x = fRow.scrollLeft;
      requestAnimationFrame(tick);
    })(0);
    fRow.addEventListener('scroll', () => { if (hold || performance.now() < until) wrap(); }, { passive: true });
    fRow.addEventListener('touchstart', () => { hold = true; }, { passive: true });
    fRow.addEventListener('touchend', () => { hold = false; pause(2500); }, { passive: true });
    fRow.addEventListener('wheel', () => pause(2500), { passive: true });
    // mouse: hover pauses, drag to scroll
    let down = false, sx = 0, sl = 0, moved = false;
    fRow.addEventListener('mouseenter', () => { hold = true; });
    fRow.addEventListener('mouseleave', () => { hold = false; down = false; fRow.classList.remove('dragging'); });
    fRow.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = fRow.scrollLeft; fRow.classList.add('dragging'); });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 3) moved = true; fRow.scrollLeft = sl - dx; wrap(); });
    addEventListener('pointerup', () => { if (!down) return; down = false; fRow.classList.remove('dragging'); pause(1500); });
    fRow.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    fRow.addEventListener('dragstart', e => e.preventDefault());
  }

  /* ---------- Exit survey ---------- */
  const survey = $('#survey'), offer = $('#offer');
  let svDone = !!store.get('tfa_survey', null);
  const t0 = Date.now();
  const showSurvey = () => {
    if (svDone || document.body.classList.contains('cmp-on') || !modal.hidden || (offer && !offer.hidden) || document.body.classList.contains('menu-open') || $('#chatBox').hidden === false) return;
    if (!store.get('tfa_offer_seen', null) && !localStorage.getItem('tfa_offer_seen')) return;  // the free-class offer goes first
    if (Date.now() - t0 < 20000) return;
    svDone = true;
    survey.hidden = false; requestAnimationFrame(() => survey.classList.add('open'));
  };
  const hideSurvey = () => { survey.classList.remove('open'); setTimeout(() => { survey.hidden = true; }, 300); };
  $$('[data-survey-close]', survey).forEach(b => b.addEventListener('click', () => { store.set('tfa_survey', { a: 'closed', at: Date.now() }); hideSurvey(); }));
  const SV = {
    fees: () => `<p>Fees depend on the course and mode. Our team will send you the exact fee on WhatsApp.</p>
      <a class="btn wide btn-wa" target="_blank" rel="noopener" href="${waLink('Hi TFA, please share the fee details for your courses.')}"><span class="roll"><span>GET FEE DETAILS</span><span>GET FEE DETAILS</span></span><span class="bi">${ICON('i-wa')}</span></a>`,
    compare: () => `<p>Tap <b>Compare</b> on up to 3 courses to see them side by side.</p>${btnHTML('COMPARE COURSES', 'href="#courses" data-sv-close', 'btn wide')}`,
    time: () => `<p>Batch timings change often, so our team shares the latest ones on WhatsApp.</p>
      <a class="btn wide btn-wa" target="_blank" rel="noopener" href="${waLink('Hi TFA, please share the upcoming batch timings.')}"><span class="roll"><span>ASK BATCH TIMINGS</span><span>ASK BATCH TIMINGS</span></span><span class="bi">${ICON('i-wa')}</span></a>`,
    unsure: () => `<p>Answer 3 quick questions and we'll suggest the best course for you.</p><button class="btn wide" data-sv-quiz><span class="roll"><span>TAKE THE QUIZ</span><span>TAKE THE QUIZ</span></span><span class="bi">${ICON('i-arrow')}</span></button>`,
    browse: () => `<p>No problem! Tap ♥ on any course to save it for later.</p><button class="btn-ghost dark" data-sv-close>OK, THANKS</button>`
  };
  survey.addEventListener('click', e => {
    const o = e.target.closest('[data-sv]');
    if (o) {
      const lead = { survey: o.dataset.sv, at: new Date().toISOString() };
      store.set('tfa_survey', lead);
      if (CONFIG.sheetUrl) fetch(CONFIG.sheetUrl, { method: 'POST', mode: 'no-cors', body: JSON.stringify(lead) }).catch(() => {});
      $('.sv-opts', survey).hidden = true;
      const d = $('.sv-done', survey); d.innerHTML = `<b class="sv-thx">Thanks for telling us! 🙏</b>${SV[o.dataset.sv]()}`; d.hidden = false;
      return;
    }
    if (e.target.closest('[data-sv-quiz]')) { hideSurvey(); const q = $('[data-open-quiz]'); if (q) q.click(); return; }
    if (e.target.closest('[data-sv-close]') || e.target.closest('.sv-done a')) hideSurvey();
  });
  if (!svDone) {
    if (matchMedia('(pointer:fine)').matches) document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 0 && scrollY > 600) showSurvey(); });
    // phones: reading far down the page and then scrolling quickly back to the top
    let deep = false;
    addEventListener('scroll', () => {
      if (!matchMedia('(pointer:coarse)').matches) return;
      if (scrollY > (document.documentElement.scrollHeight - innerHeight) * .55) deep = true;
      if (deep && scrollY < 400) { deep = false; showSurvey(); }
    }, { passive: true });
  }

  /* ---------- AI chat support ---------- */
  const chat = $('#chat'), fab = $('.chat-fab', chat), box = $('#chatBox'), log = $('.chat-log', box),
        quick = $('.chat-quick', box), form = $('.chat-form', box), input = form.q;
  let history = []; try { history = JSON.parse(sessionStorage.getItem('tfa_chat') || '[]'); } catch (_) {}
  let busy = false, aiOff = false;
  const saveHist = () => { try { sessionStorage.setItem('tfa_chat', JSON.stringify(history.slice(-30))); } catch (_) {} };

  const ACTIONS = {
    demo: () => `<button class="ca" data-ca="demo">${ICON('i-cal')}Book free demo</button>`,
    whatsapp: () => `<button class="ca wa" data-ca="whatsapp">${ICON('i-wa')}Talk to our team</button>`,
    quiz: () => `<button class="ca" data-ca="quiz">${ICON('i-search')}Take the course quiz</button>`,
    call: () => `<a class="ca" href="tel:+919974556866">${ICON('i-phone')}Call +91 99745 56866</a>`,
    map: () => `<button class="ca" data-ca="map">${ICON('i-pin')}See on map</button>`
  };
  const render = text => {
    const acts = [];
    let body = String(text).replace(/\[\[([a-z]+)(?::([a-z]+))?\]\]/g, (_, k, v) => {
      if (k === 'course' && SHORT[v]) acts.push(`<button class="ca" data-ca="course" data-id="${SHORT[v]}">${ICON('i-book')}${NAMES[SHORT[v]]}</button>`);
      else if (ACTIONS[k]) acts.push(ACTIONS[k]());
      return '';
    }).trim();
    body = esc(body)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(\+91[\d\s]{10,13}\d)/g, m => `<a href="tel:${m.replace(/\s/g, '')}">${m}</a>`)
      .replace(/([\w.]+@[\w.]+\.\w+)/g, '<a href="mailto:$1">$1</a>')
      .replace(/\n/g, '<br>');
    return body + (acts.length ? `<div class="ca-row">${[...new Set(acts)].join('')}</div>` : '');
  };
  const bubble = (role, html, cls = '') => {
    const d = document.createElement('div');
    d.className = `msg ${role} ${cls}`;
    d.innerHTML = role === 'bot' ? `<img src="/assets/img/chat-bot.svg" alt=""><div class="b">${html}</div>` : `<div class="b">${html}</div>`;
    log.append(d); log.scrollTop = log.scrollHeight;
    return d;
  };
  const QUICK = ['Which course is right for me?', 'Book a free demo', 'What are the fees?', 'Where are you located?', 'Online or offline?'];
  const setQuick = list => { quick.innerHTML = list.map(q => `<button>${esc(q)}</button>`).join(''); quick.hidden = !list.length; log.scrollTop = log.scrollHeight; };
  const WELCOME = 'Hi! 👋 I\'m the TFA Assistant. Ask me anything about our courses, free demo class or location.';

  /* Built-in answers, used when the AI is not set up or not reachable */
  const local = q => {
    const s = q.toLowerCase();
    const has = (...w) => w.some(x => s.includes(x));
    if (has('fee', 'price', 'cost', 'kitna', 'kitne', 'paisa', 'charges', 'rupee', '₹')) return 'Our course cards show the courses as Free to start. Exact fees depend on the course and mode, so our team shares them on WhatsApp or on your free demo call. [[whatsapp]] [[demo]]';
    if (has('demo', 'trial', 'free class')) return 'Yes! You can book a FREE demo class, online or offline. Fill the short form and our team will contact you on WhatsApp. [[demo]]';
    if (has('where', 'address', 'location', 'located', 'kaha', 'kahan', 'map', 'centre', 'center')) return 'We are at B-202, Kaivalyadham Apartment-1, Satellite, Ahmedabad, Gujarat. [[map]] [[call]]';
    if (has('time', 'timing', 'batch', 'schedule', 'start', 'duration', 'kab')) return 'Batch timings change often, so our team shares the latest timings on WhatsApp. You can also pick your preferred time in the demo form. [[whatsapp]] [[demo]]';
    if (has('certificate', 'certification')) return 'Yes, TFA offers certification courses. You get a certificate when you complete your course. [[demo]]';
    if (has('online', 'offline', 'hybrid', 'ghar')) return 'Both! TFA courses are hybrid: learn online from anywhere or attend offline classes at our Satellite, Ahmedabad centre. [[demo]]';
    if (has('spoken', 'english', 'angrezi', 'speaking')) return 'Spoken English helps you speak confidently: daily conversations, real-life situations, practice & feedback. [[course:spoken]] [[demo]]';
    if (has('it ', ' it', 'computer', 'coding', 'tech', 'quantum', 'software', 'programming')) return 'Quantum.IT gives you in-demand IT and tech skills for your career. [[course:it]] [[demo]]';
    if (has('ev', 'electric', 'vehicle', 'battery')) return 'Electric Vehicles Insights covers EV architecture, battery (BMS), motor & controller, charging and diagnostics. [[course:ev]] [[demo]]';
    if (has('personality', 'confidence', 'body language', 'interview', 'presentation')) return 'Personality Development builds confidence, communication, body language and presentation skills. [[course:personality]] [[demo]]';
    if (has('corporate', 'company', 'team', 'employee', 'hr', 'staff', 'workplace')) return 'Corporate Training helps teams with leadership, communication, collaboration and problem solving. [[course:corporate]] [[whatsapp]]';
    if (has('school', 'cbse', 'gseb', 'child', 'kid', 'son', 'daughter', 'beta', 'beti', 'class ', 'grade', 'tuition', 'parent')) return 'I-Sense School supports school students with the CBSE and GSEB curriculum, with personal attention for every child. [[course:school]] [[demo]]';
    if (has('which course', 'right for me', 'suggest', 'confused', 'best course', 'kaunsa', 'konsa')) return 'Tell me a little about you: are you a school student, college student, working professional or a business owner? Or take our 3-question quiz. [[quiz]]';
    if (has('course', 'program', 'list', 'offer')) return 'Our main courses:\n• Spoken English\n• Quantum.IT\n• Corporate Training\n• Electric Vehicles Insights\n• Personality Development\n• I-Sense School (CBSE / GSEB)\n[[quiz]] [[demo]]';
    if (has('human', 'person', 'call', 'contact', 'phone', 'number', 'talk')) return 'Sure! Call us on +91 99745 56866 or message our team on WhatsApp. [[whatsapp]] [[call]]';
    if (/^(hi|hello|hey|hii+|namaste|kem cho)\b/.test(s)) return 'Hello! 😊 How can I help you today? Ask about courses, fees, the free demo or our location.';
    if (has('thank', 'thanks', 'shukriya', 'dhanyavad')) return 'You\'re welcome! All the best for your learning journey. 🎓 [[demo]]';
    return 'I can help with our courses, the free demo class, certificates and our location. For anything else, our team is happy to help. [[whatsapp]] [[quiz]]';
  };

  const ask = async q => {
    if (busy || !q.trim()) return;
    busy = true; setQuick([]);
    q = q.trim().slice(0, 500);
    bubble('me', esc(q));
    history.push({ role: 'user', content: q }); saveHist();
    const typing = bubble('bot', '<span class="dots3"><i></i><i></i><i></i></span>', 'typing');
    let reply = '';
    if (!aiOff) {
      try {
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 30000);
        const r = await fetch(CONFIG.chatUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-12) }), signal: ctrl.signal });
        clearTimeout(tm);
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.reply) reply = d.reply;
        else if (d.off || r.status === 404 || r.status === 405) aiOff = true;   // not set up: switch to built-in answers
      } catch (_) { /* network problem: use built-in answer this time */ }
    }
    if (!reply) { await new Promise(res => setTimeout(res, 500)); reply = local(q); }
    typing.remove();
    bubble('bot', render(reply));
    history.push({ role: 'assistant', content: reply }); saveHist();
    busy = false;
    setQuick(history.length < 8 ? QUICK.filter(x => x.toLowerCase() !== q.toLowerCase()).slice(0, 3) : []);
    input.focus({ preventScroll: true });
  };

  const openChat = open => {
    chat.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);
    document.body.classList.toggle('chat-open', open);
    if (open) {
      box.hidden = false;
      if (!log.children.length) {
        bubble('bot', render(WELCOME));
        history.forEach(m => bubble(m.role === 'user' ? 'me' : 'bot', m.role === 'user' ? esc(m.content) : render(m.content)));
        setQuick(history.length ? [] : QUICK);
      }
      try { sessionStorage.setItem('tfa_chat_hi', '1'); } catch (_) {}
      chat.classList.remove('hi');
      setTimeout(() => input.focus({ preventScroll: true }), 250);
    } else setTimeout(() => { if (!chat.classList.contains('open')) box.hidden = true; }, 300);
  };
  fab.addEventListener('click', () => openChat(!chat.classList.contains('open')));
  $('.chat-close', box).addEventListener('click', () => openChat(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && chat.classList.contains('open') && modal.hidden) openChat(false); });
  form.addEventListener('submit', e => { e.preventDefault(); const q = input.value; input.value = ''; ask(q); });
  quick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  log.addEventListener('click', e => {
    const a = e.target.closest('[data-ca]'); if (!a) return;
    const k = a.dataset.ca, small = innerWidth < 700;
    if (k === 'demo') { if (small) openChat(false); goDemo(); }
    else if (k === 'whatsapp') { const lastQ = [...history].reverse().find(m => m.role === 'user'); window.open(waLink(`Hi TFA, ${lastQ ? 'I have a question: ' + lastQ.content : 'I want to know more about your courses.'}`), '_blank', 'noopener'); }
    else if (k === 'quiz') { const q = $('[data-open-quiz]'); if (q) q.click(); }
    else if (k === 'map') { if (small) openChat(false); $('#map').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else if (k === 'course') { const b = $(`[data-details="${a.dataset.id}"]`); if (b) b.click(); }
  });
  // small "Hi! Need help?" bubble once per visit
  let hiSeen = false; try { hiSeen = !!sessionStorage.getItem('tfa_chat_hi'); } catch (_) {}
  if (!hiSeen) setTimeout(() => { if (!chat.classList.contains('open')) chat.classList.add('hi'); setTimeout(() => chat.classList.remove('hi'), 7000); }, 6000);
})();

/* ---------- Phone: swipe carousels with dots (courses, about cards, parents points) ---------- */
(() => {
  const mq = matchMedia('(max-width:900px)');
  document.querySelectorAll('.stack, .duo, .p-points').forEach(car => {
    car.classList.add('m-car');
    const dots = document.createElement('div');
    dots.className = 'car-dots';
    dots.setAttribute('aria-hidden', 'true');
    car.after(dots);
    const items = () => [...car.children];
    const pos = el => car.scrollLeft + el.getBoundingClientRect().left - car.getBoundingClientRect().left - 24;
    const visible = () => items().filter(el => !el.hidden);
    const build = () => {
      dots.innerHTML = '';
      items().forEach((el, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.tabIndex = -1; b.hidden = el.hidden;
        b.addEventListener('click', () => car.scrollTo({ left: pos(el), behavior: 'smooth' }));
        dots.appendChild(b);
      });
      dots.hidden = visible().length < 2;
      car.scrollLeft = 0; sync();
    };
    const sync = () => {
      if (!mq.matches) return;
      const x = car.scrollLeft, vis = visible();
      let best = vis[0], d = Infinity;
      vis.forEach(el => { const dd = Math.abs(pos(el) - x); if (dd < d) { d = dd; best = el; } });
      if (x + car.clientWidth >= car.scrollWidth - 4) best = vis[vis.length - 1];
      [...dots.children].forEach((b, i) => b.classList.toggle('on', items()[i] === best));
    };
    let raf = 0;
    car.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
    items().forEach(el => new MutationObserver(build).observe(el, { attributes: true, attributeFilter: ['hidden'] }));
    mq.addEventListener('change', build);
    build();
  });
})();

/* ---------- Hide the "Free demo" pill while the demo form is on screen ---------- */
(() => {
  const demo = document.getElementById('demo');
  if (!demo || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => document.body.classList.toggle('demo-view', e.isIntersecting), { threshold: 0.15 }).observe(demo);
})();
