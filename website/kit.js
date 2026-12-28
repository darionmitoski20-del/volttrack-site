// VoltTracking Business Kit page: website preview, reservation, inquiry and walkthrough.
// Everything a visitor types stays in this browser tab until they press a send or pay button.

// ===== Settings =====
// States we serve. Add a line here when the launch area grows.
const AREA = [['NJ', 'New Jersey'], ['NY', 'New York'], ['PA', 'Pennsylvania']];
// Same plans and prices as main.js and the billing function. The kit is for 2 to 10 people, so Business is not shown.
const PLANS = [{ id: 'starter', label: 'Starter · Up to 10 workers', price: 99 }, { id: 'pro', label: 'Pro · Up to 25 workers', price: 199 }];
// The existing sign-up endpoint (Supabase function "early-access").
const FORM_API = 'https://yifstssweklevbuvzdnc.supabase.co/functions/v1/early-access';
// Stripe deposit. Both are needed: the "kit-deposit" function address and the PUBLISHABLE key (pk_test_... or pk_live_...).
// While they are empty no card field is loaded and nothing can be charged.
const PAY = { api: '', key: '' };
// Only the real domain sends anything. Everywhere else the page runs as a demo and says so.
const LIVE = /(^|\.)volttracking\.app$/.test(location.hostname);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const event = (name, key, value) => { if (window.track) window.track(name, key, value); };
const icon = (svg, name) => $('use', svg).setAttribute('href', '#i-' + name);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ===== What the visitor typed =====
const SAMPLE = { company: 'Hudson Electric', city: 'Hoboken', state: 'NJ', phone: '(201) 555-0148' };
const EMPTY = { company: '', city: '', state: 'NJ', phone: '', logo: '', logoName: '', wide: false, built: false, name: '', email: '', plan: 'starter', message: '', kit: '', intent: '' };
let draft = { ...EMPTY };
try { draft = { ...EMPTY, ...JSON.parse(sessionStorage.getItem('vt-kit') || '{}') }; } catch (e) { /* storage blocked */ }
const save = () => { try { sessionStorage.setItem('vt-kit', JSON.stringify(draft)); } catch (e) { try { sessionStorage.setItem('vt-kit', JSON.stringify({ ...draft, logo: '', logoName: '' })); } catch (e2) { /* storage blocked */ } } };

const US = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const stateName = code => (AREA.find(a => a[0] === code) || [code, code])[1];
const place = d => d.city ? d.city + ', ' + d.state : '';
function readPlace(text) { // "Hoboken, NJ" or "Hoboken, New Jersey"
  const t = text.trim().replace(/\.$/, '');
  for (const [code, name] of AREA) { const m = t.match(new RegExp('^(.{2,}?)[,\\s]+(?:' + name + ')$', 'i')); if (m) return { city: m[1].replace(/,$/, '').trim(), state: code }; }
  const m = t.match(/^(.{2,}?)[,\s]+([a-z]{2})$/i);
  return m && US.includes(m[2].toUpperCase()) ? { city: m[1].replace(/,$/, '').trim(), state: m[2].toUpperCase() } : null;
}
function readPhone(text) {
  const n = text.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(n) ? '(' + n.slice(0, 3) + ') ' + n.slice(3, 6) + '-' + n.slice(6) : '';
}

// ===== Checks. Sample details can never be sent as a real person. =====
const RULES = {
  name: v => v.trim() ? '' : 'Enter your full name.',
  company: v => v.trim() ? '' : 'Enter your company name.',
  city: v => v.trim() ? '' : 'Enter your city.',
  place: v => readPlace(v) ? '' : 'Enter your city and state, for example Hoboken, NJ.',
  phone: v => !readPhone(v) ? 'Enter a 10-digit phone number.' : /^\(\d{3}\) 555-01/.test(readPhone(v)) ? 'This is a sample number. Enter your own.' : '',
  email: v => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Enter a valid email address.' : /[@.]example(\.(com|net|org))?$/i.test(v.trim()) ? 'This is a sample address. Enter your own.' : '',
};
function mark(input, text) {
  const e = document.getElementById(input.id + '-e');
  if (e && e.textContent !== text) e.textContent = text;
  if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !text;
}
function check(form) { // shows every problem, moves to the first one
  const bad = $$('input[name]', form).filter(i => RULES[i.name] && !mark(i, RULES[i.name](i.value)));
  if (bad[0]) bad[0].focus();
  return !bad.length;
}
document.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid')) mark(e.target, ''); });
document.addEventListener('focusout', e => { if (e.target.name === 'phone' && readPhone(e.target.value)) e.target.value = readPhone(e.target.value); });

// ===== The sample website =====
const stage = $('#stage'), sites = [$('.browser', stage)];
['#res-site', '#full-stage'].forEach(s => { const n = sites[0].cloneNode(true); $(s).append(n); sites.push(n); });
$$('img', $('#full-stage')).forEach(i => i.loading = 'lazy');
// The full view shows the whole website: the same top, then the sections from #t-site.
const whole = $('#full-stage .site'); whole.append($('#t-site').content.cloneNode(true)); $('.webbot', whole).remove();
$('.webnav', whole).innerHTML = [['services', 'Services'], ['work', 'Our work'], ['reviews', 'Reviews'], ['contact', 'Contact']].map(([k, t]) => '<button type="button" data-to="' + k + '">' + t + '</button>').join('');
$('.webcopy .webbtn', whole).outerHTML = '<button type="button" data-to="contact" class="btn webbtn">' + $('.webcopy .webbtn', whole).innerHTML + '</button>';
whole.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) $('[data-sec="' + b.dataset.to + '"]', whole).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
$('#w-est').onsubmit = e => { e.preventDefault(); const m = $('.wsent', e.target); m.classList.add('on'); m.textContent = 'Nothing was sent: this is a preview. On your live site this request goes to your email.'; };
$('.site', stage).onclick = () => { location.hash = 'full'; };

function drawSite() {
  const own = !!(draft.company || draft.city || draft.phone || draft.logo);
  const d = own ? { company: draft.company || 'Your company', city: draft.city || 'Your city', state: draft.state, phone: draft.phone || 'Your phone' } : SAMPLE;
  const text = { company: d.company, phone: d.phone, city: d.city, short: d.city + ', ' + d.state, long: d.city + ', ' + stateName(d.state) };
  [...sites, $('.pv-facts')].forEach(root => {
    $$('[data-f]', root).forEach(n => n.textContent = text[n.dataset.f]);
    const brand = $('[data-brand]', root); if (!brand) return;
    const img = $('img', brand);
    img.hidden = !draft.logo; if (draft.logo) { img.src = draft.logo; img.alt = d.company + ' logo'; } else img.removeAttribute('src');
    $('svg', brand).style.display = draft.logo ? 'none' : '';
    $('span', brand).hidden = !!draft.logo && draft.wide;
  });
  $('#stage-kind').textContent = own ? 'Your preview' : 'Sample business';
  drawOrder();
}
$$('[data-device]').forEach(b => b.onclick = () => {
  $$('[data-device]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  stage.style.minHeight = innerWidth > 1180 ? stage.offsetHeight + 'px' : '';
  sites[0].classList.toggle('is-mobile', b.dataset.device === 'mobile');
  sites[2].classList.toggle('is-mobile', b.dataset.device === 'mobile');
});

// ===== Preview steps (view 12) =====
const wiz = $('#wizard'), side = $('#wiz-side');
let step = 'done', building = 0;
$('#w-state').innerHTML = AREA.map(([c, n]) => '<option value="' + c + '">' + n + '</option>').join('');

function showStep(to, focus) {
  step = to; const n = to === 'done' ? 4 : to;
  $$('[data-step]', wiz).forEach(p => p.hidden = p.dataset.step !== String(to));
  $('#wiz-no').textContent = 'STEP 0' + n + ' / 04';
  $$('#wiz-bars i').forEach((b, i) => b.classList.toggle('on', i < n));
  side.textContent = to === 'done' ? 'Edit details' : to === 1 ? 'Close' : 'Back';
  side.hidden = to === 4;
  if (to === 1) $('#w-company').value = draft.company;
  if (to === 2) { $('#w-city').value = draft.city; $('#w-state').value = AREA.some(a => a[0] === draft.state) ? draft.state : AREA[0][0]; $('#w-phone').value = draft.phone; }
  if (to === 3) drawLogo();
  if (focus) { const p = $('[data-step="' + to + '"]', wiz); ($('input:not([type=file])', p) || $('h3', p)).focus({ preventScroll: true }); }
}
function startWizard(edit) { // opens at the first thing that is still missing
  const next = edit || !draft.company ? 1 : !draft.city || !draft.phone ? 2 : 1;
  if (!edit && draft.built) showStep('done', true); else showStep(next, true);
  event('preview_started');
}
side.onclick = () => showStep(step === 'done' ? 1 : step === 1 ? 'done' : step - 1, true);
$('#wiz-reset').onclick = () => { draft = { ...draft, company: '', city: '', state: 'NJ', phone: '', logo: '', logoName: '', wide: false, built: false }; save(); drawSite(); showStep(1, true); };
wiz.addEventListener('input', e => { const k = e.target.name; if (k) { draft[k] = e.target.value.trimStart(); drawSite(); save(); } });
wiz.addEventListener('submit', async e => {
  e.preventDefault();
  const n = +e.target.dataset.step;
  if (!check(e.target)) return;
  if (n === 1) { draft.company = $('#w-company').value.trim(); showStep(2, true); }
  if (n === 2) { draft.city = $('#w-city').value.trim(); draft.state = $('#w-state').value; draft.phone = readPhone($('#w-phone').value); showStep(3, true); }
  if (n === 3) {
    const run = ++building; showStep(4, true);
    $('#b-logo').textContent = draft.logo ? 'Applying your logo' : 'Adding your company name';
    const rows = $$('.build li', wiz); rows.forEach(r => r.className = '');
    for (const r of rows) { r.className = 'now'; await wait(calm ? 150 : 750); r.className = 'ok'; }
    if (run !== building || step !== 4) return;
    draft.built = true; showStep('done', true); event('preview_built');
    if (innerWidth <= 1180) stage.scrollIntoView({ block: 'center' });
  }
  save(); drawSite();
});

// Logo: checked by its first bytes, made smaller, kept in this tab only.
const file = $('#w-logo'), drop = $('#drop');
function drawLogo() { $('#logo-file').hidden = !draft.logo; $('#logo-tip').hidden = !!draft.logo; $('#logo-name').textContent = draft.logoName; if (draft.logo) $('#logo-thumb').src = draft.logo; }
async function useLogo(f) {
  const say = t => { $('#w-logo-e').textContent = t; }; say('');
  if (!f) return;
  if (f.size > 8 * 1024 * 1024) return say('This file is over 8 MB. Choose a smaller PNG or JPG.');
  const b = new Uint8Array(await f.slice(0, 4).arrayBuffer());
  if (!(b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) && !(b[0] === 0xff && b[1] === 0xd8)) return say('Choose a PNG or JPG file.');
  const url = URL.createObjectURL(f), img = new Image();
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    draft.logo = c.toDataURL('image/png'); draft.logoName = f.name; draft.wide = c.width / c.height > 2.2;
    save(); drawLogo(); drawSite();
  } catch (e) { say('We could not open this image. Try another PNG or JPG.'); }
  URL.revokeObjectURL(url);
}
file.onchange = () => { useLogo(file.files[0]); file.value = ''; };
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => useLogo(e.dataTransfer.files[0]));
$('#logo-remove').onclick = () => { draft.logo = draft.logoName = ''; draft.wide = false; save(); drawLogo(); drawSite(); file.focus(); };

// ===== Full-page views: #reserve, #inquiry, #demo, #full =====
const views = Object.fromEntries($$('dialog.view').map(d => [d.id, d]));
const ALIAS = { start: 'inquiry', questions: 'faq' }; // links to the older version of this page
let want = '', opener = null;
function route() {
  let id = location.hash.slice(1);
  if (ALIAS[id]) { id = ALIAS[id]; history.replaceState(null, '', '#' + id); if (!views[id]) document.getElementById(id).scrollIntoView(); }
  Object.values(views).forEach(d => { if (d.id !== id && d.open) d.close(); });
  if (views[id] && !views[id].open) { opener = document.activeElement; views[id].showModal(); views[id].scrollTop = 0; opened(id); }
}
function opened(id) {
  if (id === 'reserve') { paid = false; fillCompany(); showPanel('company'); event('reserve_opened'); }
  if (id === 'inquiry') openInquiry();
  if (id === 'demo') { playDemo(0); event('watch_demo'); }
}
Object.values(views).forEach(d => d.addEventListener('close', () => {
  if (d.id === 'demo') stopDemo();
  if (location.hash === '#' + d.id) history.replaceState(null, '', location.pathname + location.search);
  if (opener && opener.isConnected && location.hash !== '#website-preview') opener.focus({ preventScroll: true });
}));
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return e.target.closest('dialog').close();
  const go = e.target.closest('[data-go]'); if (go) return showPanel(go.dataset.go);
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  if (a.dataset.want) want = a.dataset.want;
  if ('start' in a.dataset) {
    e.preventDefault(); const edit = a.dataset.start === 'edit';
    Object.values(views).forEach(d => d.open && d.close());
    history.pushState(null, '', '#website-preview'); startWizard(edit);
    (innerWidth <= 1180 && !(draft.built && !edit) ? wiz : $('#website-preview')).scrollIntoView();
  }
});

// ===== Reservation (views 13 to 15) =====
const reserve = views.reserve, fCompany = $('#f-company'), fPay = $('#f-pay');
const MODE = PAY.api && PAY.key ? 'stripe' : LIVE ? 'request' : 'demo';
let paid = false; // true only after the server confirmed the deposit with Stripe
const planOf = () => PLANS.find(p => p.id === draft.plan) || PLANS[0];
$('#plans').insertAdjacentHTML('beforeend', PLANS.map(p => '<label class="plan"><input type="radio" name="plan" value="' + p.id + '"><b>' + p.label + '</b><span><b>$' + p.price + '</b><small class="small dim"> / month</small></span></label>').join(''));

function drawOrder() {
  const who = [draft.company, place(draft)].filter(Boolean);
  $$('[data-order]').forEach(o => {
    o.innerHTML = '<div class="box order"><div class="bt"><h3>Business Kit</h3><svg class="y" width="29" height="29"><use href="#i-bolt"/></svg></div><p class="dim small who-for"></p>'
      + [['Website', '$1,500'], ['App setup', 'Included'], ['Total', '$1,500'], ['After approval', '$1,000']].map(([t, v]) => '<div class="bt order-row">' + t + '<b>' + v + '</b></div>').join('')
      + '<div class="bt line due"><b>' + (paid ? 'Paid today' : 'Due today') + '</b><div class="num gold">$500</div></div><p class="small dim">Your deposit counts toward the $1,500 total. It becomes non-refundable once work begins.</p>'
      + '<p class="line small later">App &nbsp; · &nbsp; Free for 2 months, then $' + planOf().price + '/month<br>Hosting &amp; domain &nbsp; · &nbsp; Free for year one, then $99/year</p></div>';
    $('.who-for', o).textContent = who.join(' \u00a0 / \u00a0 ');
  });
}
function showPanel(name) {
  $$('[data-panel]', reserve).forEach(p => p.hidden = p.dataset.panel !== name);
  const at = { company: 0, plan: 1, deposit: 2, done: 3 }[name];
  $$('#res-steps li').forEach((l, i) => { l.className = i < at ? 'on ok' : i === at ? 'on' : ''; if (i === at) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
  if (name === 'plan') $$('#plans input').forEach(i => i.checked = i.value === planOf().id);
  if (name === 'deposit') openPay();
  drawOrder(); reserve.scrollTop = 0; $('[data-panel="' + name + '"] h2').focus({ preventScroll: true });
}
function fillCompany() { // only what the visitor typed, never the sample
  $('#c-name').value = draft.name; $('#c-company').value = draft.company; $('#c-email').value = draft.email; $('#c-place').value = place(draft); $('#c-phone').value = draft.phone;
  $$('.err', fCompany).forEach(e => e.textContent = ''); $$('[aria-invalid]', fCompany).forEach(i => i.removeAttribute('aria-invalid')); areaNote();
}
function areaNote() {
  const p = readPlace($('#c-place').value), n = $('#area-note'), out = p && !AREA.some(a => a[0] === p.state);
  n.hidden = !out;
  if (out) n.innerHTML = 'We’re starting in ' + AREA.map(a => a[1]).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. Please <a href="#inquiry" data-want="Website + app">send an inquiry</a> so we can confirm your area before you pay.';
}
function keepContact(form) {
  const v = n => form.elements[n].value.trim(), p = readPlace(v('place'));
  draft.name = v('name'); draft.company = v('company'); draft.email = v('email'); draft.phone = readPhone(v('phone')) || v('phone');
  if (p) { draft.city = p.city; draft.state = p.state; }
  save(); drawSite();
}
fCompany.addEventListener('input', () => { keepContact(fCompany); areaNote(); });
fCompany.addEventListener('submit', e => { e.preventDefault(); if (check(fCompany)) { keepContact(fCompany); showPanel('plan'); } });
$('#plans').onchange = e => { draft.plan = e.target.value; save(); drawOrder(); };
$('#f-plan').addEventListener('submit', e => { e.preventDefault(); showPanel('deposit'); event('plan_chosen', 'plan', draft.plan); });

// ===== Deposit. The card number is typed into Stripe's own field and never reaches this page. =====
let stripe, card, busy = false;
const payBtn = $('#pay-btn'), payErr = $('#pay-err');
const setPay = (text, on) => { $('span', payBtn).textContent = text; payBtn.disabled = busy = !!on; };
async function openPay() {
  payErr.textContent = ''; $('#pay-card').hidden = MODE === 'request'; $('#pay-later').hidden = MODE !== 'request';
  $('.stripe').hidden = MODE === 'request'; if (MODE === 'request') $('.pay-head b').textContent = 'Your reservation';
  setPay(MODE === 'request' ? 'Send my reservation' : 'Pay $500 deposit');
  if (MODE !== 'stripe' || card) return;
  try {
    if (!window.Stripe) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://js.stripe.com/v3/'; s.onload = ok; s.onerror = no; document.head.append(s); });
    stripe = window.Stripe(PAY.key);
    card = stripe.elements().create('card', { hidePostalCode: true, style: { base: { color: '#fff', fontFamily: 'Inter, Arial, sans-serif', fontSize: '16px', '::placeholder': { color: '#aaa' } }, invalid: { color: '#ff9c8f' } } });
    $('#card').textContent = ''; $('#card').classList.add('live'); card.mount('#card');
  } catch (e) { payErr.textContent = 'The secure card field did not load. Check your connection and open this step again.'; card = null; }
}
const post = async (url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out.error || ''), { show: r.status === 400 || r.status === 429 });
  return out;
};
fPay.addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  payErr.textContent = '';
  const okName = MODE === 'request' || mark($('#p-name'), $('#p-name').value.trim() ? '' : 'Enter the name on your card.');
  const okTerms = mark($('#p-agree'), $('#p-agree').checked ? '' : 'Please agree to the terms to continue.');
  if (!okName) return $('#p-name').focus(); if (!okTerms) return $('#p-agree').focus();
  const missing = ['name', 'company', 'email', 'phone'].some(k => RULES[k](draft[k])) || !draft.city;
  if (missing) { showPanel('company'); return check(fCompany); }
  if (!draft.kit) { draft.kit = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); save(); }
  setPay(MODE === 'request' ? 'Sending…' : 'Processing…', true);
  try {
    if (MODE === 'demo') await demoPay(); else if (MODE === 'request') await sendReservation(); else await realPay();
  } catch (err) {
    payErr.textContent = err.show && err.message ? err.message : MODE === 'request' ? 'We could not send this. Please email contact@volttracking.app.' : 'The payment did not go through. Your card was not charged by this step. Please try again.';
    event('deposit_failed');
  }
  setPay(MODE === 'request' ? 'Send my reservation' : 'Pay $500 deposit');
});
async function realPay() {
  const who = { kit: draft.kit, plan: planOf().id, name: draft.name, company: draft.company, email: draft.email, phone: draft.phone, place: place(draft), agree: true };
  const made = await post(PAY.api, { action: 'create', intent: draft.intent, ...who });
  draft.intent = made.intent; save();
  if (made.status !== 'succeeded') {
    if (!card) throw Object.assign(new Error('The secure card field did not load. Reload the page and try again.'), { show: true });
    const r = await stripe.confirmCardPayment(made.secret, { payment_method: { card, billing_details: { name: $('#p-name').value.trim(), email: draft.email } } });
    if (r.error) throw Object.assign(new Error(r.error.message + ' No deposit was taken. You can try again or use another card.'), { show: true });
  }
  // The browser's word is not enough: the server asks Stripe whether the deposit was paid.
  for (let i = 0; i < 5; i++) {
    const s = await post(PAY.api, { action: 'status', intent: draft.intent, kit: draft.kit });
    if (s.status === 'succeeded') { event('deposit_paid', 'plan', draft.plan); draft.kit = draft.intent = ''; save(); paid = true; return finish('Reservation', 'Your kit is <em>reserved.</em>', 'We received your $500 deposit. We’ll email ' + '\u0001' + ' about the materials we need for your website.'); }
    await wait(1500);
  }
  finish('Payment pending', 'We’re checking <em>your payment.</em>', 'Your bank is still confirming the $500 deposit. Please do not pay again. We’ll email ' + '\u0001' + ' when it is confirmed, or write to contact@volttracking.app.');
}
async function demoPay() {
  await wait(calm ? 200 : 1200);
  if ($('#demo-result').value === 'declined') throw Object.assign(new Error('Demo: the card was declined. No deposit was taken. You can try again or use another card.'), { show: true });
  draft.kit = ''; save();
  finish('Demo, no payment taken', 'Test <em>complete.</em>', 'This is where a customer sees that the $500 deposit was received. No card was charged, nothing was sent and no reservation was created.');
}
async function sendReservation() {
  await post(FORM_API, { name: draft.name, email: draft.email, phone: draft.phone, crew: '', plan: 'Kit, ' + planOf().label.split(' ')[0] + ' plan', company: draft.company + ', ' + place(draft), source: 'website-package', _honey: '' });
  if (window.gtag) gtag('event', 'generate_lead', { form: 'business-kit' });
  draft.kit = ''; save();
  finish('Request sent', 'We got <em>your request.</em>', 'No payment was taken. We’ll email ' + '\u0001' + ' a secure Stripe link for the $500 deposit.');
}
function finish(tag, head, text) { // \u0001 stands for the visitor's email, added as plain text
  $('#done-tag').textContent = tag; $('#done-h').innerHTML = head; $('#done-p').textContent = text.replace('\u0001', draft.email); showPanel('done');
}

// ===== Inquiry (view 16) =====
const fInq = $('#f-inq'), inqBtn = $('#inq-btn');
function openInquiry() {
  $('#inq-fields').hidden = false; $('#inq-done').hidden = true; $('#inq-err').textContent = '';
  $('#q-name').value = draft.name; $('#q-company').value = draft.company; $('#q-email').value = draft.email; $('#q-place').value = place(draft); $('#q-phone').value = draft.phone; $('#q-msg').value = draft.message;
  if (want) $('#q-want').value = want;
  $$('.err', fInq).forEach(e => e.textContent = ''); $$('[aria-invalid]', fInq).forEach(i => i.removeAttribute('aria-invalid'));
  $('#inq-h').focus({ preventScroll: true }); event('inquiry_opened');
}
fInq.addEventListener('input', () => { draft.message = $('#q-msg').value; keepContact(fInq); });
fInq.addEventListener('submit', async e => {
  e.preventDefault(); if (inqBtn.disabled || !check(fInq)) return;
  keepContact(fInq); $('#inq-err').textContent = ''; inqBtn.disabled = true; $('span', inqBtn).textContent = 'Sending…';
  const msg = $('#q-msg').value.trim(), done = (h, t) => { $('#inq-done-h').textContent = h; $('#inq-done-p').textContent = t; $('#inq-fields').hidden = true; $('#inq-done').hidden = false; $('#inq-done-h').focus(); };
  try {
    if (!LIVE) { await wait(calm ? 100 : 700); done('Demo, nothing was sent', 'On volttracking.app this inquiry goes to contact@volttracking.app and the customer gets a confirmation email.'); }
    else {
      const out = await post(FORM_API, { name: draft.name, email: draft.email, phone: draft.phone, crew: '', plan: $('#q-want').value, company: draft.company + ', ' + place(draft), source: 'website-package', message: msg, _honey: fInq.elements._honey.value });
      if (window.gtag) gtag('event', 'generate_lead', { form: 'kit-inquiry' });
      // The endpoint answers message:true once it stores the message field. Until then, ask for it by email.
      done('We got your inquiry.', 'We’ll get in touch soon. Check ' + draft.email + ' for a message from us.' + (msg && !out.message ? ' Please reply to it with your question, so we have it in writing.' : ''));
      draft.message = ''; save();
    }
  } catch (err) { $('#inq-err').textContent = err.show && err.message ? err.message : 'We could not send this. Please email contact@volttracking.app.'; }
  inqBtn.disabled = false; $('span', inqBtn).textContent = 'Send my inquiry';
});

// ===== Demo notice, never shown on volttracking.app =====
if (!LIVE) {
  const bar = pay => '<div class="demo-bar"><span>Demo mode: nothing is sent and no card is charged.</span>' + (pay ? '<label>Test result <select id="demo-result"><option value="paid">Payment approved</option><option value="declined">Card declined</option></select></label>' : '') + '</div>';
  if (MODE === 'demo') reserve.insertAdjacentHTML('beforeend', bar(true));
  views.inquiry.insertAdjacentHTML('beforeend', bar(false));
}

// ===== App features: click, keyboard, or scrolling past =====
const rows = $$('.featline'), screens = $$('.scr'), names = rows.map(r => $('button', r).textContent.replace(/^\d+/, ''));
let feat = 0, held = false;
function showFeature(i) {
  if (i === feat) return; feat = i;
  rows.forEach((r, k) => { const on = k === i, b = $('button', r); r.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); icon($('svg', b), on ? 'minus' : 'cross'); $('p', r).hidden = !on; });
  screens.forEach((s, k) => s.classList.toggle('on', k === i));
}
rows.forEach((r, i) => $('button', r).onclick = () => { held = true; showFeature(i); event('feature', 'name', names[i]); });

// ===== FAQ =====
$$('.quest button').forEach(b => b.onclick = () => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); icon($('svg', b), open ? 'minus' : 'cross'); document.getElementById(b.getAttribute('aria-controls')).hidden = !open; });

// ===== Scrolling: feature list and the active link in the header =====
const featBox = $('#app-features'), links = $$('.links a[href^="#"]:not(.btn)').map(a => [a, $(a.getAttribute('href'))]);
let tick = false;
function onScroll() {
  tick = false; const h = innerHeight, r = featBox.getBoundingClientRect();
  if (r.bottom < 0 || r.top > h) held = false;
  if (!held && innerWidth > 1180) { // from the section filling the screen to its end passing by; no extra page height
    const from = h * .36, to = h * .8 - r.height, p = (from - r.top) / Math.max(from - to, 240);
    showFeature(Math.max(0, Math.min(5, Math.floor(p * 6))));
  }
  let now = links[0][0]; links.forEach(([a, s]) => { if (s.getBoundingClientRect().top < h * .4) now = a; });
  links.forEach(([a]) => { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });

// ===== Watch demo =====
const demoStage = $('#demo-stage'), chapters = $$('.chapters li'), playBtn = $('#demo-play');
let ch = 0, timer = 0, left = 5000, since = 0;
const screenOf = i => () => { const n = $('#feat-phone').cloneNode(true); $$('.scr', n).forEach((s, j) => { s.loading = 'eager'; s.className = j === i ? 'scr on' : 'scr'; }); return n; };
const scenes = [() => $('#t-request').content.firstElementChild.cloneNode(true), screenOf(0), screenOf(3)]; // the form, Time tracking, Job costs
function playDemo(i) {
  ch = i; const n = scenes[i](); n.removeAttribute('id'); $$('[id]', n).forEach(x => x.removeAttribute('id')); n.classList.add('scene-in'); demoStage.replaceChildren(n);
  chapters.forEach((c, k) => { c.classList.toggle('on', k === i); if (k === i) $('button', c).setAttribute('aria-current', 'step'); else $('button', c).removeAttribute('aria-current'); });
  left = 5000; setDemo(!calm);
}
function setDemo(run) {
  clearTimeout(timer); views.demo.classList.toggle('paused', !run);
  $('span', playBtn).textContent = run ? 'Pause' : 'Play'; icon($('svg', playBtn), run ? 'pause' : 'play'); playBtn.dataset.on = run ? '1' : '';
  if (run) { since = Date.now(); timer = setTimeout(() => playDemo((ch + 1) % 3), left); } else left = Math.max(300, left - (Date.now() - since));
}
function stopDemo() { clearTimeout(timer); demoStage.replaceChildren(); }
playBtn.onclick = () => setDemo(!playBtn.dataset.on);
chapters.forEach((c, i) => $('button', c).onclick = () => playDemo(i));

// ===== Phone menu =====
const burger = $('.burger'), menu = $('#menu');
const setMenu = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); icon($('svg', burger), open ? 'close' : 'menu'); };
burger.onclick = () => setMenu(!menu.classList.contains('open'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });

// ===== Start =====
drawSite(); route();
if (draft.built) showStep('done');
