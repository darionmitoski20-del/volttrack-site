// Website + app page: "see it with your name" and the request form.
var SAMPLE = 'https://darionmitoski20-del.github.io/websitedmowolttrack/';
var API = 'https://yifstssweklevbuvzdnc.supabase.co/functions/v1/early-access';
var $ = function (s) { return document.querySelector(s); };

function say(el, text, kind) { el.textContent = text; el.className = 'formmsg ' + (kind || ''); }

$('#try').addEventListener('submit', function (e) {
  e.preventDefault();
  var name = $('#t-name').value.trim(), town = $('#t-town').value.trim().replace(/,?\s*(NJ|New Jersey)\.?$/i, '');
  if (!name) { say($('#t-msg'), 'Please enter your company name.', 'err'); $('#t-name').focus(); return; }
  say($('#t-msg'), 'Opened in a new tab. Like it? Fill in the form below.');
  if (!$('#s-company').value) $('#s-company').value = name;
  if (!$('#s-town').value) $('#s-town').value = town;
  if (window.track) track('see_my_website');
  window.open(SAMPLE + '?n=' + encodeURIComponent(name) + (town ? '&c=' + encodeURIComponent(town) : ''), '_blank', 'noopener');
});

$('#site-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var form = this, msg = form.querySelector('.formmsg'), btn = form.querySelector('button');
  var v = function (n) { return form.elements[n].value.trim(); };
  var stop = function (n, text) { say(msg, text, 'err'); form.elements[n].focus(); };
  if (!v('name')) return stop('name', 'Please enter your name.');
  if (!v('company')) return stop('company', 'Please enter your company name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) return stop('email', 'Please enter a valid email.');
  btn.disabled = true; btn.textContent = 'Sending...'; say(msg, '');
  var FAIL = 'We could not send this. Please email contact@volttracking.app.';
  fetch(API, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: v('name'), email: v('email'), phone: v('phone'), crew: '', plan: v('want'),
      company: v('company') + (v('town') ? ', ' + v('town') : ''), source: 'website-package', _honey: v('_honey')
    })
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (out) {
      if (res.ok) {
        form.reset();
        say(msg, 'Got it! We will contact you soon. Check your email for a message from us.', 'ok');
        if (window.gtag) gtag('event', 'generate_lead', { form: 'website-package' });
      } else say(msg, (res.status === 400 || res.status === 429) && out.error ? out.error : FAIL, 'err');
    });
  }).catch(function () { say(msg, FAIL, 'err'); })
    .then(function () { btn.disabled = false; btn.textContent = 'Send my request'; });
});

document.querySelectorAll('[data-want]').forEach(function (a) {
  a.addEventListener('click', function () { $('#s-want').value = a.dataset.want; });
});

$('.menu').onclick = function () { $('.menu').setAttribute('aria-expanded', $('#nav').classList.toggle('open')); };
$('#nav').onclick = function () { $('#nav').classList.remove('open'); $('.menu').setAttribute('aria-expanded', false); };
