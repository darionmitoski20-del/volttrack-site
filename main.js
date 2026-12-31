// The website: trial form, plan reader sample, notifications, savings, pricing.
// Loaded after plan/plan.js. quiz.js uses PLANS and money from here.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const usd = v => '$' + Math.round(v).toLocaleString('en-US');

// ---------- menu ----------
$('.menu').onclick = () => $('.menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open')));
$('#nav').onclick = () => { $('#nav').classList.remove('open'); $('.menu').setAttribute('aria-expanded', 'false'); };

// ---------- plan reader: the drawing stands still, only the devices can be tapped ----------
const view = $('.view'), sheet = $('.sheet'), marks = $('#p-marks'), NS = 'http://www.w3.org/2000/svg';
const DONE = { 'E1.01': [1, 2, 3, 4], 'E1.02': [0, 1, 2] };       // done when the page opens (positions in the room)
let tried = false, cur, shown = [];
PLAN.sheets.forEach(s => { let k = 0; s.dev = s.dev.map(([type, room, x, y]) => ({ type, room, x, y, done: room === '101' && DONE[s.no].includes(k++) })); });
marks.setAttribute('viewBox', '0 0 ' + PLAN.w + ' ' + PLAN.h);

// A phone shows one classroom, a computer shows two. Nothing scrolls or zooms.
function layout() {
  const wide = view.clientWidth > 600, x = 160, y = 226, w = wide ? 972 : 491, h = 461, k = view.clientWidth / w;
  view.style.height = h * k + 'px';
  sheet.style.cssText = 'width:' + PLAN.w * k + 'px;height:' + PLAN.h * k + 'px;transform:translate(' + -x * k + 'px,' + -y * k + 'px)';
  shown = cur.dev.filter(d => d.room === '101' || (wide && d.room === '102'));
  marks.innerHTML = '';
  shown.forEach(d => {
    const near = Math.min(...shown.filter(o => o !== d).map(o => Math.hypot(o.x - d.x, o.y - d.y)));
    d.g = document.createElementNS(NS, 'g'); d.g.setAttribute('transform', 'translate(' + d.x + ' ' + d.y + ')');
    d.g.innerHTML = '<circle class="hit" r="' + Math.min(Math.max(22 / k, 18), near / 2) + '"/><circle class="m" r="' + (d.type === 'light' || d.type === 'em' ? 19 : 14.5) + '"/>';
    d.g.onclick = () => { d.done = !d.done; if (window.track && !tried) { tried = true; track('used_plan_reader'); } draw(); };
    marks.append(d.g);
  });
  draw();
}
function draw() {
  const n = shown.filter(d => d.done).length;
  shown.forEach(d => d.g.setAttribute('class', d.done ? 'done' : ''));
  $('#p-done').textContent = n; $('#p-all').textContent = 'of ' + shown.length + ' done'; $('#p-bar').style.width = n / shown.length * 100 + '%';
  $('#p-allbtn').textContent = n === shown.length ? 'Start again' : 'Mark all done';
}
function openSheet(i) {
  cur = PLAN.sheets[i]; $('#p-img').src = 'plan/' + cur.no + '.svg?v=2'; $('#p-img').alt = 'Sample ' + cur.name.toLowerCase() + ' plan of a classroom';
  $$('.sheets button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); layout();
}
PLAN.sheets.forEach((s, i) => { const b = el('button', '', s.name); b.type = 'button'; b.onclick = () => openSheet(i); $('.sheets').append(b); });
$('#p-allbtn').onclick = () => { const v = !shown.every(d => d.done); shown.forEach(d => d.done = v); draw(); };
openSheet(0);
let vw = view.clientWidth; addEventListener('resize', () => { if (view.clientWidth !== vw) { vw = view.clientWidth; layout(); } });

// ---------- notifications, worded like the real ones ----------
const bolt = '<span class="mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4.5 13.6h6L9.6 22l9.9-12.6h-6.4z"/></svg></span>';
$('#push').innerHTML = [
  ['Inspection in 3 days: Rough-in', 'Mon 8:00 AM', 'Riverside High School, Thu at 9:00 AM.'],
  ['Reminder sent', 'Fri 2:00 PM', '2 crew members were asked to submit hours for this week.'],
  ['Mike Torres submitted hours', 'Fri 3:12 PM', 'Mike Torres submitted 41h 30m for this week.'],
  ['All hours are in', 'Fri 3:40 PM', 'Everybody with hours that week has submitted. You can approve them now.'],
].map(([t, w, p]) => '<li>' + bolt + '<b>' + t + '</b><time>' + w + '</time><p>' + p + '</p></li>').join('');

// ---------- savings ----------
const save = () => { const h = +$('#s-h').value, r = +$('#s-r').value; $('#o-h').value = h; $('#o-r').value = '$' + r; $('#o-c').textContent = usd(h * r * 4.3); };
$('#savings').oninput = save; save();

// ---------- pricing ----------
const PLANS = [
  { n: 'Starter', c: 99, d: 'For small shops getting started.', f: ['Up to 10 workers', '6 AI plan readings a month', '30 questions about plans', 'Clock in and out with location', 'Timesheets and job costs', 'Team chat'] },
  { n: 'Pro', c: 199, d: 'For contractors with several jobs at once.', f: ['Everything in Starter', 'Up to 25 workers', '15 AI plan readings a month', '100 questions about plans', 'Inspections and reports', 'Receipts scanned by AI'] },
  { n: 'Business', c: 399, d: 'For bigger shops with several crews.', f: ['Everything in Pro', 'Bids: due dates, walkthroughs and amounts', 'Unlimited workers', '40 AI plan readings a month', 'Unlimited questions about plans', 'Setup help with your first job', 'Monthly data backups'] },
];
let yearly = false;
// ===== Stripe TEST payments =====
// Only shown when the page is opened with ?pay=test. Everybody else sees "Start free trial".
// These are Stripe test-mode links: no real money moves.
const TEST_PAY = {
  Starter: { m: 'test_3cI4gt8N9ba32BSfg90Ba00', y: 'test_9B6bIV4wT91VfoEec50Ba01' },
  Pro: { m: 'test_bJe9AN1kHdibgsIgkd0Ba02', y: 'test_00wdR39Rd0vp0tK6JD0Ba03' },
  Business: { m: 'test_00w00d6F10vpgsIaZT0Ba04', y: 'test_6oUcMZ9Rd0vp2BS5Fz0Ba05' },
};
const query = new URLSearchParams(location.search);
const paidPlan = Object.keys(TEST_PAY).find(n => n === query.get('paid'));
const testPay = query.get('pay') === 'test' || !!paidPlan;
const payLink = n => 'https://buy.stripe.com/' + TEST_PAY[n][yearly ? 'y' : 'm'] + '?prefilled_promo_code=' + (yearly ? 'EARLYYEAR' : 'EARLY50');

const money = v => '$' + (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(2));
function price() {
  $('.plans').innerHTML = PLANS.map((p, i) => '<article class="plan"><h3>' + p.n + '</h3><p class="d">' + p.d + '</p><p class="a"><b>' + money(yearly ? Math.round(p.c * 10 / 12) : p.c) + '</b>a month</p><p class="f">'
    + (yearly ? money(p.c * 10) + ' a year. After the trial, ' + money(p.c / 2) + ' off the first year.' : money(p.c / 2) + ' for the first month after the trial.') + '</p>'
    + (testPay ? '<a class="btn' + (i === 1 ? '' : ' line') + '" href="' + payLink(p.n) + '">Subscribe (test)</a>' : '<a class="btn' + (i === 1 ? '' : ' line') + '" href="#early-access" data-plan="' + p.n + '">Start free trial</a>')
    + '<ul>' + p.f.map(x => '<li>' + x + '</li>').join('') + '</ul></article>').join('');
}
$$('[data-bill]').forEach(b => b.onclick = () => { yearly = b.dataset.bill === 'y'; $$('[data-bill]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); price(); });
price();
if (testPay) {
  if (paidPlan) track('test_paid', 'plan', paidPlan);
  const bar = document.createElement('p');
  bar.className = 'testpay';
  bar.setAttribute('role', 'status');
  bar.textContent = paidPlan
    ? 'Test payment complete. Plan: ' + paidPlan + '. No real money was charged.'
    : 'Test mode. Pay with card 4242 4242 4242 4242, any future date and any CVC. No real money is charged.';
  $('.plans').before(bar);
  window.addEventListener('load', () => $('#pricing').scrollIntoView());
}

// ---------- trial form ----------
// Early access sign-ups are emailed to this address through FormSubmit (formsubmit.co).
// The form posts normally (not in the background) so FormSubmit can also send the
// thank-you email to the person who signed up. FormSubmit shows a quick "I'm not a robot"
// step, then sends the visitor back here with ?joined=1.
const LEAD_EMAIL = 'contact@volttracking.app';
// Our own sign-up endpoint (Supabase function "early-access", sends email through Resend).
const LEAD_API = 'https://yifstssweklevbuvzdnc.supabase.co/functions/v1/early-access';

const THANK_YOU = first => [
  `Hi${first ? ' ' + first : ''},`,
  '',
  "Thanks for asking for a VoltTracking free trial. We got your request!",
  '',
  "We'll email you as soon as your account is ready. Your 14 free days start then. After that, your first month is 50% off. There is no setup fee, and no credit card is needed to start.",
  '',
  'While you wait, try the live demo: https://app.volttracking.app/',
  '',
  'Questions, or want a quick walkthrough for your crew? Just reply to this email.',
  '',
  'The VoltTracking team',
  LEAD_EMAIL,
].join('\n');

document.querySelectorAll('.lead-form').forEach(form => {
  form.addEventListener('submit', e => {
    const msg = form.querySelector('.formmsg');
    const data = new FormData(form);
    if (data.get('_honey')) { e.preventDefault(); return; } // bot trap
    const email = (data.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.preventDefault();
      show(msg, 'Please enter a valid email.', 'err');
      form.querySelector('[name=email]').focus();
      return;
    }
    const nameField = form.querySelector('[name=name]');
    if (nameField && !nameField.value.trim()) { e.preventDefault(); show(msg, 'Please enter your name.', 'err'); nameField.focus(); return; }
    const name = nameField ? nameField.value.trim() : '';
    form.querySelector('[name=_autoresponse]').value = THANK_YOU(name.split(' ')[0]);
    form.querySelector('[name=_subject]').value = 'New VoltTracking free trial: ' + (name || email);
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending...';
    // First try our own email service (thank-you email from contact@volttracking.app).
    // If it is not set up yet, fall back to FormSubmit.
    e.preventDefault();
    const payload = {};
    ['name', 'email', 'company', 'phone', 'crew', 'plan', 'source', '_honey'].forEach(k => payload[k] = (data.get(k) || '').toString().trim());
    Object.assign(payload, window.vtFrom ? { came_from: vtFrom.from, ad: vtFrom.ad || '' } : {});  // from.js
    fetch(LEAD_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(async res => {
        const out = await res.json().catch(() => ({}));
        if (res.ok) {
          form.reset();
          show(msg, "Got it! We'll set up your account. Check your email for a message from us.", 'ok');
          if (window.gtag) gtag('event', 'generate_lead');
          if (window.fbq) fbq('track', 'Lead');
          btn.disabled = false; btn.textContent = 'Start free trial';
        } else if (res.status === 400 || res.status === 429) {
          show(msg, out.error || 'Please check the form.', 'err');
          btn.disabled = false; btn.textContent = 'Start free trial';
        } else {
          HTMLFormElement.prototype.submit.call(form); // FormSubmit fallback
        }
      })
      .catch(() => HTMLFormElement.prototype.submit.call(form));
  });
});

// Back from FormSubmit: show the thank-you message.
if (new URLSearchParams(location.search).get('joined') === '1') {
  const msg = document.querySelector('.lead-form .formmsg');
  show(msg, "Got it! We'll set up your account. Check your email for a message from us.", 'ok');
  if (window.gtag) gtag('event', 'generate_lead');
  if (window.fbq) fbq('track', 'Lead');
  history.replaceState(null, '', location.pathname + location.hash);
}

// Back button after sending: turn the button on again.
window.addEventListener('pageshow', () => document.querySelectorAll('.lead-form button[type=submit]').forEach(b => { b.disabled = false; b.textContent = 'Start free trial'; }));

function show(el, text, kind) {
  if (!el) return;
  el.textContent = text;
  el.className = 'formmsg ' + kind;
}

// Plan buttons fill the Plan field of the early access form
document.addEventListener('click', e => {
  const a = e.target.closest('[data-plan]');
  const f = document.getElementById('f-plan');
  if (a && f) f.value = a.dataset.plan;
});

// ---------- the sample website with the visitor's company name ----------
$('#try').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#t-name').value.trim(), msg = $('#t-msg');
  msg.classList.toggle('err', !name);
  if (!name) { msg.textContent = 'Please enter your company name.'; $('#t-name').focus(); return; }
  msg.textContent = 'Opened in a new tab.';
  if (window.track) track('see_my_website');
  window.open('https://darionmitoski20-del.github.io/websitedmowolttrack/?n=' + encodeURIComponent(name), '_blank', 'noopener');
});
