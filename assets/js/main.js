/* Birmingham Smiles: behaviour only. All styling is Tailwind utility classes in index.html.
   Performance rules used here:
   - only transform/opacity are animated (compositor-friendly)
   - looping animations run only while their element is on screen
   - pointer/scroll handlers are throttled with requestAnimationFrame
   - everything respects prefers-reduced-motion */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raf = (fn) => { let queued = false; return (...a) => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fn(...a); }); }; };

/* ---------- Looping animations that pause when off screen ---------- */
const loops = new Map();
const loopObserver = new IntersectionObserver((entries) => entries.forEach((e) => {
  const a = loops.get(e.target);
  if (a) e.isIntersecting ? a.play() : a.pause();
}), { rootMargin: '80px' });
function loop(el, keyframes, options) {
  const a = el.animate(keyframes, { iterations: Infinity, ...options });
  a.pause();
  loops.set(el, a);
  loopObserver.observe(el);
}

/* ---------- Reusable auto-advancing slider ----------
   The active segment's fill animates over `ms` and advances the slide when done.
   Pauses on hover/focus, while a review is expanded, with the pause button,
   and never auto-plays under reduced motion. */
function autoSlider({ root, swipe, ms, onShow }) {
  const slides = $$('[data-slide]', root);
  const segs = $$('[data-seg]', root);
  const fills = segs.map((s) => s.firstElementChild);
  const playBtn = $('[data-play]', root);
  let idx = 0, on = !calm, hold = false, off = false, anim;

  const expanded = () => !!$('[aria-expanded="true"]', root);
  const sync = () => { if (anim) (on && !hold && !off && !expanded() ? anim.play() : anim.pause()); };

  function show(i) {
    idx = (i + slides.length) % slides.length;
    slides.forEach((el, k) => {
      const active = k === idx;
      el.classList.toggle('opacity-100', active);
      el.classList.toggle('opacity-0', !active);
      el.classList.toggle('invisible', !active);
      el.setAttribute('aria-hidden', String(!active));
    });
    segs.forEach((b, k) => {
      b.setAttribute('aria-current', String(k === idx));
      fills[k].style.transform = k < idx ? 'scaleX(1)' : 'scaleX(0)';
    });
    onShow?.(idx, slides[idx]);
    anim?.cancel();
    if (calm) { fills[idx].style.transform = 'scaleX(1)'; return; }
    anim = fills[idx].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, fill: 'forwards', easing: 'linear' });
    anim.onfinish = () => show(idx + 1);
    sync();
  }

  $('[data-prev]', root)?.addEventListener('click', () => show(idx - 1));
  $('[data-next]', root)?.addEventListener('click', () => show(idx + 1));
  segs.forEach((b, k) => b.addEventListener('click', () => show(k)));
  if (playBtn) {
    if (calm) playBtn.classList.add('hidden');
    playBtn.addEventListener('click', () => {
      on = !on;
      playBtn.textContent = on ? '❚❚' : '▶';
      playBtn.setAttribute('aria-label', (on ? 'Pause' : 'Start') + ' automatic sliding');
      sync();
    });
  }
  const setHold = (v) => () => { hold = v; sync(); };
  root.addEventListener('pointerenter', setHold(true));
  root.addEventListener('pointerleave', setHold(false));
  root.addEventListener('focusin', setHold(true));
  root.addEventListener('focusout', setHold(false));
  root.addEventListener('click', () => queueMicrotask(sync));

  // Swipe / drag
  let x0 = null;
  (swipe || root).addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'ArrowLeft') show(idx - 1);
  });

  // Pause the timer while the slider is scrolled out of view
  new IntersectionObserver(([e]) => { off = !e.isIntersecting; sync(); }).observe(root);

  show(0);
}

/* ---------- Hero dentist slider ---------- */
autoSlider({
  root: $('#hero-slider'), swipe: $('#hero-swipe'), ms: 5000,
  onShow: (i, el) => {
    $('#hero-name').textContent = el.dataset.name;
    $('#hero-role').textContent = el.dataset.role;
    $('#hero-link').textContent = el.dataset.linkText;
    if (calm) return;
    $('#hero-info').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
    el.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 5800, easing: 'ease-out' });
  },
});

/* ---------- Google reviews slider (+ "Read full review") ---------- */
autoSlider({
  root: $('#reviews-slider'), swipe: $('#reviews-swipe'), ms: 9000,
  onShow: (i, el) => {
    $('#reviews-count').textContent = `${i + 1} / ${$$('[data-slide]', $('#reviews-slider')).length}`;
    if (!calm) el.animate([{ transform: 'translateX(28px)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' });
  },
});
$$('[data-more]').forEach((btn) => btn.addEventListener('click', () => {
  const quote = $('[data-quote]', btn.closest('figure'));
  const open = btn.getAttribute('aria-expanded') !== 'true';
  quote.classList.toggle('line-clamp-6', !open);
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? 'Show less' : 'Read full review';
}));

if (!calm) {
  /* Scroll reveal (runs once per element) */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }],
      { duration: 800, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards', delay: (e.target.dataset.i % 3) * 90 });
    io.unobserve(e.target);
  }), { threshold: 0.1 });
  $$('[data-reveal]').forEach((el, i) => { el.dataset.i = i; io.observe(el); });

  /* Drifting glows and floating chips */
  $$('[data-drift]').forEach((el, i) => loop(el,
    [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${i % 2 ? -50 : 50}px, 35px) scale(1.12)` }],
    { duration: 10000 + i * 2000, direction: 'alternate', easing: 'ease-in-out' }));
  $$('[data-float]').forEach((el, i) => loop(el,
    [{ transform: 'translateY(0)' }, { transform: 'translateY(-12px)' }],
    { duration: 3200 + i * 600, direction: 'alternate', easing: 'ease-in-out' }));

  /* Light sheen sweeping across gradient buttons (transform only, no repaint of the gradient) */
  $$('[data-shimmer]').forEach((el, i) => {
    const sheen = document.createElement('span');
    sheen.setAttribute('aria-hidden', 'true');
    sheen.className = 'pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/40 to-transparent';
    el.append(sheen);
    loop(sheen, [{ transform: 'translateX(0)' }, { transform: 'translateX(420%)' }],
      { duration: 1400, delay: i * 250, endDelay: 2600, easing: 'ease-in-out' });
  });

  /* Phone icon rings, then rests */
  $$('[data-ring]').forEach((el, i) => loop(el,
    [{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }],
    { duration: 900, delay: i * 300, endDelay: 2600, easing: 'ease-in-out' }));

  /* Slow orbit rings behind the hero arch */
  $$('[data-spin]').forEach((el) => loop(el, [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }],
    { duration: 45000, direction: el.dataset.spin === 'reverse' ? 'reverse' : 'normal', easing: 'linear' }));

  /* Ticker loop */
  const ticker = $('#ticker');
  ticker.innerHTML += ticker.innerHTML;
  loop(ticker, [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 32000, easing: 'linear' });

  /* Count-up for the 20% figure */
  const num = $('#count20');
  const cio = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    const start = performance.now();
    const step = (t) => {
      const p = Math.min((t - start) / 1200, 1);
      num.textContent = Math.round(20 * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    cio.disconnect();
  }, { threshold: 0.6 });
  cio.observe(num);

  /* Hero arch tilts toward the pointer (fine pointers only) */
  if (matchMedia('(pointer: fine)').matches) {
    const hero = $('#home'), tilt = $('#tilt');
    hero.addEventListener('pointermove', raf((e) => {
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      tilt.style.transform = `perspective(1100px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg)`;
    }));
    hero.addEventListener('pointerleave', () => { tilt.style.transform = 'none'; });
  }
}

/* ---------- Service cards: cursor spotlight + preselect the form chip ---------- */
$$('[data-spot]').forEach((card) => {
  card.style.setProperty('--x', '-999px');
  card.addEventListener('pointermove', raf((e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', e.clientX - r.left + 'px');
    card.style.setProperty('--y', e.clientY - r.top + 'px');
  }));
  card.addEventListener('pointerleave', () => card.style.setProperty('--x', '-999px'));
});
$$('[data-service]').forEach((a) => a.addEventListener('click', () => {
  const r = $$('input[name="service"]').find((x) => x.value === a.dataset.service);
  if (r) r.checked = true;
}));

/* ---------- "Open now" from the posted hours (clinic time zone: Central) ---------- */
const hours = { 1: [8, 17], 2: [8, 17], 3: [7, 15.5], 4: [7, 15.5], 5: [8, 12] };
const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
const get = (t) => parts.find((p) => p.type === t).value;
const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
const now = (Number(get('hour')) % 24) + Number(get('minute')) / 60;
const today = hours[day];
const isOpen = !!today && now >= today[0] && now < today[1];
$('#open-now').innerHTML = `<span class="size-2.5 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-slate-400'}"></span>${isOpen ? 'Open now' : 'Closed right now'}. See hours below.`;
const row = $(`[data-day="${day}"]`);
if (row) row.classList.add('rounded-xl', 'bg-indigo-50', 'px-3', 'font-bold', 'text-indigo-800');

/* ---------- Appointment form: PREVIEW ONLY, nothing is sent ----------
   Connect this to your backend (Drupal webform, API, etc.) before going live. */
const t = new Date(), p2 = (n) => String(n).padStart(2, '0');
const todayISO = `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
$('#appt-date').min = todayISO;
$('#quick-date').min = todayISO;

/* Hero quick-book bar: copies the choice into the real form below and jumps to it */
$('#quick-book').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const chip = $$('input[name="service"]').find((x) => x.value === f.get('service'));
  if (chip) chip.checked = true;
  if (f.get('date')) $('#appt-date').value = f.get('date');
  $('#appointment').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  setTimeout(() => $('#appointment-form input[name="name"]').focus({ preventScroll: true }), calm ? 0 : 700);
});
$('#appointment-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target), box = $('#form-status');
  $('#form-msg').textContent = `Preview only. Nothing was sent. Requested: ${f.get('service')} on ${f.get('date')} at ${f.get('time')}. Please call 205-979-8655 to book.`;
  box.classList.remove('hidden'); box.classList.add('flex');
  if (!calm) {
    box.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)' });
    $('#check').animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 600, delay: 150, fill: 'backwards', easing: 'ease-out' });
  }
});

/* ---------- Reading progress bar (scaleX, throttled) ---------- */
const bar = $('#progress');
const tick = raf(() => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
});
addEventListener('scroll', tick, { passive: true });
tick();
