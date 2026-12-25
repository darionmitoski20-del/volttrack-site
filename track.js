// Visit analytics (Google Analytics 4): page views and the events below.
// Same measurement ID as the demo app, so one visit can be followed from the website into the demo.
// Nothing loads until the measurement ID (G-...) is filled in.
// Open the site once with ?notrack=1 to leave your own visits out (?notrack=0 turns it back on).
(function () {
  var ID = 'G-1LV3B0E2KH';
  var q = new URLSearchParams(location.search);
  try {
    if (q.get('notrack') === '1') localStorage.setItem('vt-notrack', '1');
    if (q.get('notrack') === '0') localStorage.removeItem('vt-notrack');
    if (localStorage.getItem('vt-notrack')) ID = '';
  } catch (e) { /* storage blocked */ }
  window.track = function () {};
  if (!ID) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ID, { area: 'website' });
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
  window.track = function (event, key, value) {
    var p = { area: 'website' };
    if (key) p[key] = String(value);
    gtag('event', event, p);
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button'); if (!el) return;
    var href = el.getAttribute('href') || '';
    if (href.indexOf('app.volttracking.app') > -1) track('open_demo');
    else if (href.indexOf('websitedmowolttrack') > -1) track('open_sample_site');
    else if (href.indexOf('website/') === 0) track('website_page_link');
    else if (href.indexOf('buy.stripe.com') > -1) track('test_checkout');
    else if (href === '#quiz') track('quiz_link');
    else if (el.dataset.plan) track('pick_plan', 'plan', el.dataset.plan);
    else if (el.dataset.bill) track('billing_toggle', 'billing', el.dataset.bill === 'y' ? 'yearly' : 'monthly');
    else if (el.closest('.tabs')) track('feature_tab', 'feature', el.textContent.trim());
  });
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.querySelector('.lead-form'), calc = document.getElementById('savings'), video = document.querySelector('video');
    if (form) form.addEventListener('focusin', function () { track('form_started'); }, { once: true });
    if (calc) calc.addEventListener('input', function () { track('used_calculator'); }, { once: true });
    if (video) video.addEventListener('play', function () { track('played_video'); }, { once: true });
  });
})();
