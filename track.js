// Visit analytics (Microsoft Clarity): recordings, heatmaps and the events below.
// Same Clarity project as the demo app, so one visit can be followed from the website into the demo.
// Nothing loads until the project ID is filled in.
// Open the site once with ?notrack=1 to leave your own visits out (?notrack=0 turns it back on).
(function () {
  var ID = 'zxw70aag6e';
  var q = new URLSearchParams(location.search);
  try {
    if (q.get('notrack') === '1') localStorage.setItem('vt-notrack', '1');
    if (q.get('notrack') === '0') localStorage.removeItem('vt-notrack');
    if (localStorage.getItem('vt-notrack')) ID = '';
  } catch (e) { /* storage blocked */ }
  window.track = function () {};
  if (!ID) return;
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.clarity.ms/tag/' + ID;
  document.head.appendChild(s);
  window.track = function (event, key, value) {
    if (key) window.clarity('set', key, String(value));
    window.clarity('event', event);
  };
  window.clarity('set', 'area', 'website');
  if (q.get('utm_source')) window.clarity('set', 'source', q.get('utm_source'));

  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button'); if (!el) return;
    var href = el.getAttribute('href') || '';
    if (href.indexOf('volttrack-demo') > -1) track('open_demo');
    else if (href.indexOf('buy.stripe.com') > -1) track('test_checkout');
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
