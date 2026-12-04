/* The Fortune Academy — business features
   WhatsApp, free-demo booking, course filter/search, course details,
   course-finder quiz, FAQ, back-to-top, mobile action bar, offer popup. */
(() => {
  /* ---------- Settings: change these in one place ---------- */
  const CONFIG = {
    whatsapp: '919974556866',          // WhatsApp number with country code, no "+"
    sheetUrl: '',                      // optional: Google Apps Script web-app URL to also save leads in a Google Sheet
    offerDelayMs: 35000,               // when the one-time "free class" popup appears
    // Google rating badge: copy these from your Google Business Profile. Leave rating empty to show "Read our Google reviews".
    google: {
      rating: '',                      // e.g. '4.9'
      count: '',                       // e.g. '120'
      url: 'https://www.google.com/maps/search/?api=1&query=The+Fortune+Academy+Kaivalyadham+Satellite+Ahmedabad'
    },
    chatUrl: '/api/chat'               // AI chat support endpoint (served by server.js)
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const waLink = text => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;

  /* ---------- WhatsApp links ---------- */
  $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- Course data (read from the cards already on the page) ---------- */
  const NAMES = { 'c-spoken': 'Spoken English', 'c-it': 'Quantum.IT', 'c-corporate': 'Corporate Training',
    'c-ev': 'Electric Vehicles Insights', 'c-personality': 'Personality Development', 'c-school': 'I-Sense School' };
  const LEARN = {
    'c-spoken': ['Speak confidently', 'Daily conversations', 'Real-life situations', 'Practice & feedback'],
    'c-corporate': ['Leadership', 'Communication', 'Collaboration', 'Problem solving'],
    'c-personality': ['Confidence', 'Communication', 'Body language', 'Self awareness', 'Positive mindset', 'Presentation practice'],
    'c-ev': ['EV architecture', 'Battery (BMS)', 'Motor & controller', 'Charging system', 'Diagnostics']
  };
  const course = id => {
    const card = document.getElementById(id);
    return {
      id, name: NAMES[id],
      title: card.querySelector('h3').innerHTML,
      desc: card.querySelector('.stack-copy p').textContent,
      img: card.querySelector('.frame img').getAttribute('src'),
      url: card.querySelector('.card-actions a.btn').getAttribute('href'),
      learn: LEARN[id] || []
    };
  };
  const ARROW = '<span class="bi"><svg><use href="#i-arrow"/></svg></span>';
  const btnHTML = (label, attrs, cls = 'btn') => `<a class="${cls}" ${attrs}><span class="roll"><span>${label}</span><span>${label}</span></span>${ARROW}</a>`;

  /* ---------- Modal ---------- */
  const modal = $('#modal'), mbody = $('.modal-body', modal);
  let lastFocus = null;
  const openModal = html => {
    lastFocus = document.activeElement;
    mbody.innerHTML = html;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('open'));
    document.body.classList.add('modal-open');
    $('.modal-x', modal).focus();
  };
  const closeModal = () => {
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    setTimeout(() => { modal.hidden = true; mbody.innerHTML = ''; }, 300);
    if (lastFocus) lastFocus.focus();
  };
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  /* ---------- Prefill + jump to the demo form ---------- */
  const form = $('#demoForm');
  const goDemo = (courseName, mode) => {
    if (courseName) form.course.value = courseName;
    if (mode && mode !== 'Both') $$('input[name="mode"]', form).forEach(r => { r.checked = r.value === mode; });
    if (!modal.hidden) closeModal();
    $('#demo').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => form.name.focus({ preventScroll: true }), 700);
  };
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-demo]');
    if (d) { e.preventDefault(); goDemo(d.dataset.demo, d.dataset.mode); }
  });

  /* ---------- Course details ---------- */
  const detailsHTML = c => `
    <div class="cd">
      <div class="cd-media"><img src="${c.img}" alt=""></div>
      <div class="cd-copy">
        <span class="c-num">COURSE DETAILS</span>
        <h3 class="display" id="modalTitle">${c.title}</h3>
        <ul class="meta"><li><svg><use href="#i-school"/></svg>All Levels</li><li class="free">Free</li><li>Online &amp; Offline</li><li>Certificate</li></ul>
        <p>${c.desc}</p>
        ${c.learn.length ? `<h4>What you'll learn</h4><ul class="learn">${c.learn.map(l => `<li><svg><use href="#i-check"/></svg>${l}</li>`).join('')}</ul>`
                         : `<p class="note">Full syllabus is shared on your free demo call.</p>`}
        <div class="cd-actions">
          ${btnHTML('ENROLL NOW', `href="${c.url}"`)}
          ${btnHTML('BOOK FREE DEMO', `href="#demo" data-demo="${c.name}"`, 'btn btn-cream')}
          <a class="cd-wa" target="_blank" rel="noopener" href="${waLink(`Hi TFA, I want to know more about the ${c.name} course.`)}"><svg><use href="#i-wa"/></svg>Ask on WhatsApp</a>
        </div>
      </div>
    </div>`;
  $$('[data-details]').forEach(b => b.addEventListener('click', () => openModal(detailsHTML(course(b.dataset.details)))));

  /* ---------- Course filter + search ---------- */
  const cards = $$('.stack-card'), chips = $$('.chip'), search = $('#courseSearch'), none = $('.no-results');
  let filter = 'all';
  const applyFilter = () => {
    const q = (search.value || '').trim().toLowerCase();
    let i = 0;
    cards.forEach(c => {
      const okCat = filter === 'all' || c.dataset.cat.split(' ').includes(filter);
      const okText = !q || c.textContent.toLowerCase().includes(q);
      const show = okCat && okText;
      c.hidden = !show;
      if (show) { c.style.setProperty('--i', i); i++; }
    });
    none.hidden = i > 0;
  };
  chips.forEach(ch => ch.addEventListener('click', () => {
    filter = ch.dataset.filter;
    chips.forEach(x => x.classList.toggle('on', x === ch));
    applyFilter();
  }));
  search.addEventListener('input', applyFilter);

  /* ---------- Course-finder quiz ---------- */
  const QUIZ = [
    { q: 'Who are you?', key: 'who', a: ['School student', 'College student', 'Working professional', 'Business owner / HR'] },
    { q: 'What do you want to improve?', key: 'goal', a: [
      ['Speak English fluently', 'c-spoken'], ['Learn IT / tech skills', 'c-it'], ['Confidence & personality', 'c-personality'],
      ['Team & leadership skills', 'c-corporate'], ['Electric vehicle technology', 'c-ev'], ['School studies (CBSE / GSEB)', 'c-school']] },
    { q: 'How do you like to learn?', key: 'mode', a: ['Online', 'Offline', 'Both'] }
  ];
  let step = 0, answers = {};
  const quizStep = () => {
    if (step >= QUIZ.length) return quizResult();
    const s = QUIZ[step];
    return `
      <div class="quiz">
        <div class="quiz-top"><span class="c-num">QUESTION ${step + 1} / ${QUIZ.length}</span>
          <div class="quiz-bar"><i style="width:${(step / QUIZ.length) * 100}%"></i></div></div>
        <h3 class="display" id="modalTitle">${s.q}</h3>
        <div class="quiz-opts">${s.a.map((o, i) => `<button class="quiz-opt" data-i="${i}">${Array.isArray(o) ? o[0] : o}</button>`).join('')}</div>
        ${step ? '<button class="quiz-back">← Back</button>' : ''}
      </div>`;
  };
  const quizResult = () => {
    let id = answers.goal;
    if (answers.who === 'Business owner / HR' && id === 'c-personality') id = 'c-corporate';
    const c = course(id);
    return `
      <div class="quiz quiz-done">
        <span class="c-num">YOUR BEST MATCH</span>
        <div class="match"><img src="${c.img}" alt=""><div><h3 class="display" id="modalTitle">${c.title}</h3>
          <p>${c.desc}</p><small>Mode: ${answers.mode}</small></div></div>
        <div class="cd-actions">
          ${btnHTML('BOOK FREE DEMO', `href="#demo" data-demo="${c.name}" data-mode="${answers.mode}"`)}
          <button class="btn-ghost dark" data-details-open="${c.id}">VIEW DETAILS</button>
          <button class="quiz-back" data-restart>↺ Start again</button>
        </div>
      </div>`;
  };
  const renderQuiz = () => { mbody.innerHTML = quizStep(); };
  mbody.addEventListener('click', e => {
    const opt = e.target.closest('.quiz-opt');
    if (opt) {
      const s = QUIZ[step], o = s.a[+opt.dataset.i];
      answers[s.key] = Array.isArray(o) ? o[1] : o;
      step++; renderQuiz(); return;
    }
    if (e.target.closest('[data-restart]')) { step = 0; answers = {}; renderQuiz(); return; }
    if (e.target.closest('.quiz-back')) { step = Math.max(0, step - 1); renderQuiz(); return; }
    const det = e.target.closest('[data-details-open]');
    if (det) mbody.innerHTML = detailsHTML(course(det.dataset.detailsOpen));
  });
  $$('[data-open-quiz]').forEach(b => b.addEventListener('click', () => { step = 0; answers = {}; openModal(quizStep()); }));

  /* ---------- Free demo form → WhatsApp (+ optional Google Sheet) ---------- */
  const msg = $('.form-msg', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const phone = (d.phone || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    $$('.fld', form).forEach(f => f.classList.remove('bad'));
    const bad = [];
    if (!d.name.trim()) bad.push('name');
    if (!/^[6-9]\d{9}$/.test(phone)) bad.push('phone');
    if (!d.course) bad.push('course');
    if (bad.length) {
      bad.forEach(n => form[n].closest('.fld').classList.add('bad'));
      msg.textContent = 'Please fill your name, a valid 10-digit mobile number and a course.';
      msg.className = 'form-msg err';
      form[bad[0]].focus();
      return;
    }
    const lead = { ...d, phone, at: new Date().toISOString() };
    try { const all = JSON.parse(localStorage.getItem('tfa_leads') || '[]'); all.push(lead); localStorage.setItem('tfa_leads', JSON.stringify(all)); } catch (_) {}
    if (CONFIG.sheetUrl) fetch(CONFIG.sheetUrl, { method: 'POST', mode: 'no-cors', body: JSON.stringify(lead) }).catch(() => {});
    const text = `Hi TFA, I want to book a FREE demo class.\nName: ${d.name}\nMobile: ${phone}\nCourse: ${d.course}\nMode: ${d.mode}\nPreferred time: ${d.time}`;
    window.open(waLink(text), '_blank', 'noopener');
    msg.textContent = `Thank you, ${d.name.split(' ')[0]}! WhatsApp is opening — just press send and our team will call you back.`;
    msg.className = 'form-msg ok';
    form.classList.add('sent');
    try { localStorage.setItem('tfa_offer_seen', '1'); } catch (_) {}
  });
  form.phone.addEventListener('input', () => { form.phone.value = form.phone.value.replace(/[^\d+ ]/g, ''); });

  /* ---------- Back to top + mobile bar visibility ---------- */
  const top = $('.to-top');
  const onScroll = () => {
    const y = scrollY;
    top.classList.toggle('show', y > 900);
    document.body.classList.toggle('past-hero', y > 500);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- One-time "free class" offer ---------- */
  const offer = $('#offer');
  let seen = false; try { seen = !!localStorage.getItem('tfa_offer_seen'); } catch (_) {}
  const showOffer = () => {
    if (seen || !modal.hidden || document.body.classList.contains('menu-open')) return;
    const r = $('#demo').getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) return;            // already looking at the form
    seen = true; try { localStorage.setItem('tfa_offer_seen', '1'); } catch (_) {}
    offer.hidden = false; document.body.classList.add('offer-open');
    requestAnimationFrame(() => { offer.classList.add('open'); $('.offer-card .btn', offer).focus({ preventScroll: true }); });
  };
  const hideOffer = () => { offer.classList.remove('open'); document.body.classList.remove('offer-open'); setTimeout(() => { offer.hidden = true; }, 350); };
  $$('[data-offer-close], .offer-wa', offer).forEach(b => b.addEventListener('click', hideOffer));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !offer.hidden) hideOffer(); });
  if (!seen) {
    setTimeout(showOffer, CONFIG.offerDelayMs);
    document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 0 && scrollY > 600) showOffer(); });
  }

  /* shared with tfa-extra.js */
  window.TFA = { CONFIG, NAMES, LEARN, course, openModal, closeModal, goDemo, waLink, btnHTML, modal, mbody };
})();
