// ===== SETTINGS =====
// Paste your Google Apps Script web app URL here (see SETUP.md).
const SHEET_URL = '';

// ===== Lead forms -> Google Sheet =====
document.querySelectorAll('.lead-form').forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = form.parentElement.querySelector('.formmsg') || form.querySelector('.formmsg');
    const data = new FormData(form);
    if (data.get('website')) return; // bot trap
    const email = (data.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      show(msg, 'Please enter a valid email.', 'err');
      form.querySelector('[name=email]').focus();
      return;
    }
    const nameField = form.querySelector('[name=name]');
    if (nameField && !nameField.value.trim()) { show(msg, 'Please enter your name.', 'err'); nameField.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending...';
    const body = new URLSearchParams();
    ['name', 'email', 'company', 'phone', 'crew', 'plan'].forEach(k => body.append(k, (data.get(k) || '').toString().trim()));
    body.append('source', form.dataset.source || '');
    body.append('page', location.href);
    try {
      if (!SHEET_URL) throw new Error('Form is not connected yet');
      await fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', body });
      form.reset();
      show(msg, "You're on the list! We'll email you soon with your early access.", 'ok');
      if (window.gtag) gtag('event', 'generate_lead');
      if (window.fbq) fbq('track', 'Lead');
    } catch (err) {
      show(msg, 'Something went wrong. Please try again or email us.', 'err');
      console.error(err);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });
});
function show(el, text, cls) { if (!el) return; el.textContent = text; el.className = 'formmsg ' + cls; }

// Plan buttons remember the chosen plan
document.querySelectorAll('[data-plan]').forEach(a => a.addEventListener('click', () => {
  const f = document.querySelector('#early-access input[name=plan]'); if (f) f.value = a.dataset.plan;
}));

// ===== Pricing toggle =====
document.querySelectorAll('.toggle button').forEach(b => b.addEventListener('click', () => {
  const yearly = b.dataset.bill === 'y';
  document.querySelectorAll('.toggle button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('[data-price]').forEach(p => {
    const m = +p.dataset.price; p.textContent = '$' + (yearly ? Math.round(m * 10 / 12) : m);
  });
  document.querySelectorAll('.bill').forEach(x => x.textContent = yearly ? 'Billed yearly. You save 2 months.' : 'Billed monthly. Cancel anytime.');
}));

// ===== Savings calculator =====
const calc = { hrsBid: 10, bids: 4, crew: 6, minDay: 20, rate: 60 };
const defs = [
  ['hrsBid', 'Hours counting devices per bid', 1, 0, 80, v => v + 'h'],
  ['bids', 'Bids per month', 1, 0, 40, v => '' + v],
  ['crew', 'Electricians on your crew', 1, 1, 100, v => '' + v],
  ['minDay', 'Minutes a day each on paper hours & receipts', 5, 0, 120, v => v + 'm'],
  ['rate', 'Average cost per hour', 5, 15, 250, v => '$' + v],
];
const rows = document.getElementById('calc-rows');
defs.forEach(([k, label, step, min, max, fmt]) => {
  const r = document.createElement('div'); r.className = 'row';
  r.innerHTML = `<span>${label}</span><div class="step"><button type="button" aria-label="Less: ${label}">−</button><output></output><button type="button" aria-label="More: ${label}">+</button></div>`;
  const [minus, plus] = r.querySelectorAll('button'); const out = r.querySelector('output');
  const upd = d => { calc[k] = Math.min(max, Math.max(min, calc[k] + d)); out.textContent = fmt(calc[k]); total(); };
  minus.onclick = () => upd(-step); plus.onclick = () => upd(step);
  out.textContent = fmt(calc[k]); rows.appendChild(r);
});
function total() {
  const h = calc.hrsBid * calc.bids + calc.crew * (calc.minDay / 60) * 5 * 4.3;
  document.getElementById('calc-cost').textContent = '$' + Math.round(h * calc.rate).toLocaleString('en-US');
  document.getElementById('calc-hours').textContent = Math.round(h) + ' hours';
}
total();

// ===== Compare table =====
const Y = '<svg aria-label="Yes" role="img" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const N = '<svg aria-label="No" role="img" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9aa6bd" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>';
const rowsC = [
  ['Made only for electrical contractors', N, N, Y],
  ['AI counts devices from your plans', N, N, Y],
  ['AI reads receipts, bid invites & punch lists', N, N, Y],
  ['Conduit bending calculator for the crew', N, N, Y],
  ['Hours, timesheets & payroll approval', Y, Y, Y],
  ['One price per company, not per user', N, N, Y],
  ['Set up in an afternoon', Y, N, Y],
];
document.getElementById('compare').innerHTML =
  '<div class="tr"><div></div><div>Time-tracking apps</div><div>Construction software</div><div>VoltTrack</div></div>' +
  rowsC.map(r => `<div class="tr"><div>${r[0]}</div><div>${r[1]}</div><div>${r[2]}</div><div>${r[3]}</div></div>`).join('');

// ===== Counter + reveal on scroll =====
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const counters = document.querySelectorAll('#counter, .m-counter');
if (counters.length && !reduce) {
  const start = performance.now();
  const tick = t => { const k = Math.min(1, (t - start) / 1800); const v = Math.round(857 * (1 - Math.pow(1 - k, 3))); counters.forEach(c => c.textContent = v); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }) : null;
document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
