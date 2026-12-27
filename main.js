// ===== SETTINGS =====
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

// ===== Design: feature tabs, savings calculator, pricing, mobile menu =====
const $=s=>document.querySelector(s),features=[
['AI Takeoffs','M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M3 12H21M8 9V7H16V9M8 15V17H16V15','Count devices by room.','Upload your plans and review counts by floor, sheet or room. Ask a question about a specific device before you price the job.','Level 2 · Device count',['Receptacles|126','Light fixtures|84','Data outlets|32'],'242 devices'],
['Time Tracking','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14','See hours before payroll.','Crews log time from their phones. Review weekly totals and spot who is approaching overtime.','Weekly hours',['Mike J.|38 h','Sam R.|32 h','Alex T.|36 h'],'106 crew hours'],
['Job Sites','M2 21H22M5 21V3H15V21M15 9H20V21M8 7H11M8 11H11M8 15H11','Check progress from the office.','See completed installs, open punch items and upcoming inspections for each job site.','Riverside High School',['Installed devices|548 / 857','Open items|12','Rough-in inspection|Thu'],'64% installed'],
['Materials','M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22M7 4.5L17 9.5','Turn receipts into job costs.','Take a photo of a supply receipt. AI reads the line items and prices so you can track material costs by site.','Supply receipt',['EMT conduit|$124','Couplings|$36','Junction boxes|$48'],'Total $208'],
['Inspections & Reports','M5 2H15L20 7V22H5ZM14 2V8H20M9 13H16M9 17H14','Be ready for every inspection.','You and your crew get a reminder 3 days and 1 day before, by email and on the phone. Export hours and labor reports when you need them.','Upcoming inspections',['Rough-in, Riverside High|Tomorrow','Above ceiling, Westfield|In 3 days','Final, Oak Street Medical|In 9 days'],'2 reminders sent']]
features.forEach(([name,path,h,p,title,rows,total],i)=>{
let b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name;$('.tabs').append(b)
b.onclick=e=>{document.querySelectorAll('.tabs button').forEach(el=>el.setAttribute('aria-pressed',el===b));$('#category').textContent=name;$('#headline').textContent=h;$('#description').textContent=p;$('.sheet').innerHTML='<h3>'+title+'</h3>Demo project'+rows.map(r=>'<div>'+r.split('|')[0]+'<b>'+r.split('|')[1]+'</b></div>').join('')+'<strong>'+total+'</strong>';if(e)$('#features').scrollIntoView()};if(!i)b.onclick()})
function compute(){let h=+$('#time').value,r=+$('#rate').value;$('#hours').value=h;$('#dollars').value='$'+r;$('#cost').textContent='$'+Math.round(h*r*4.3).toLocaleString('en-US')}
$('#savings').oninput=compute;compute()
let yearly=false
const PLANS = [
  { n: 'Starter', c: 99, d: 'For small shops getting started.', f: ['Up to 10 workers', '6 AI plan readings a month', '30 questions about plans', 'Clock in and out with location', 'Timesheets and job costs', 'Team chat'] },
  { n: 'Pro', c: 199, d: 'For contractors with several jobs at once.', pop: true, f: ['Everything in Starter', 'Up to 25 workers', '15 AI plan readings a month', '100 questions about plans', 'Inspections and reports', 'Receipts scanned by AI'] },
  { n: 'Business', c: 399, d: 'For bigger shops with several crews.', f: ['Everything in Pro', 'Bids: due dates, walkthroughs and amounts', 'Unlimited workers', '40 AI plan readings a month', 'Unlimited questions about plans', 'Setup help with your first job', 'Monthly data backups'] },
];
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
  $('.cards').innerHTML = PLANS.map(p => {
    const per = yearly ? Math.round(p.c * 10 / 12) : p.c;
    const bill = yearly ? 'Billed ' + money(p.c * 10) + ' a year. 2 months free.' : 'Billed monthly. Cancel anytime.';
    return '<article class="plan' + (p.pop ? ' pop' : '') + '">'
      + (p.pop ? '<span class="badge">Most popular</span>' : '')
      + '<h3>' + p.n + '</h3><p class="desc">' + p.d + '</p>'
      + '<div class="amount"><b>' + money(per) + '</b><span>/ month</span></div>'
      + '<p class="bill">' + bill + '</p>'
      + '<p class="launch">14 days free, then ' + money(p.c / 2) + (yearly ? ' off your first year' : ' for your first month') + '</p>'
      + (testPay
        ? '<a class="btn ' + (p.pop ? 'access' : 'ghost access') + '" href="' + payLink(p.n) + '">Subscribe (test)</a>'
        : '<a class="btn ' + (p.pop ? 'access' : 'ghost access') + '" href="#early-access" data-plan="' + p.n + '">Start free trial</a>')
      + '<ul class="feat">' + p.f.map(x => '<li>' + x + '</li>').join('') + '</ul></article>';
  }).join('');
}
price();
document.querySelectorAll('[data-bill]').forEach(btn => btn.addEventListener('click', () => {
  yearly = btn.dataset.bill === 'y';
  document.querySelectorAll('[data-bill]').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
  price();
}));
if (testPay) {
  if (paidPlan) track('test_paid', 'plan', paidPlan);
  const bar = document.createElement('p');
  bar.className = 'testpay';
  bar.setAttribute('role', 'status');
  bar.textContent = paidPlan
    ? 'Test payment complete. Plan: ' + paidPlan + '. No real money was charged.'
    : 'Test mode. Pay with card 4242 4242 4242 4242, any future date and any CVC. No real money is charged.';
  $('.cards').before(bar);
  window.addEventListener('load', () => $('#pricing').scrollIntoView());
}
$('.menu').onclick=()=>$('.menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'));$('nav').onclick=()=>{$('nav').classList.remove('open');$('.menu').setAttribute('aria-expanded',false)}

