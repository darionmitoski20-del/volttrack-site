// Where a visitor first came from (Facebook, Google, an ad link). Kept in this browser, passed on to the live demo
// and sent with the trial form, so the admin panel shows which ads bring clients. The demo app has the same rules (src/lib/from.ts).
(function () {
  var KEY = 'vt-from', q = new URLSearchParams(location.search);
  var clean = function (v) { return (v || '').toLowerCase().replace(/[^a-z0-9 ._-]+/g, ' ').trim().slice(0, 40); };
  var ALIAS = { fb: 'facebook', meta: 'facebook', ig: 'instagram', adwords: 'google-ads', googleads: 'google-ads', yt: 'youtube', newsletter: 'email' };
  var SITES = [[/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
    [/(^|\.)google\.[a-z.]+$/, 'google'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'], [/(^|\.)bing\.com$/, 'bing'], [/^(t\.co|x\.com|twitter\.com)$/, 'x']];
  function read() {
    var named = clean(q.get('from') || q.get('utm_source')), host = '';
    if (named) { named = ALIAS[named] || named; return named === 'google' && /^(cpc|ppc|paid)/i.test(q.get('utm_medium') || '') ? 'google-ads' : named; }
    if (q.has('gclid') || q.has('gbraid') || q.has('wbraid')) return 'google-ads';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) { /* no page before this one */ }
    for (var i = 0; i < SITES.length; i++) if (SITES[i][0].test(host)) return SITES[i][1];
    if (q.has('fbclid')) return 'facebook';
    return host.indexOf('.') > 0 && !/(^|\.)volttracking\.app$/.test(host) ? clean(host) : 'direct';
  }
  var now = { from: read(), ad: clean(q.get('ad') || q.get('utm_campaign')) || null }, first = null;
  try { first = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* storage blocked */ }
  // The first place stays, unless it was only "direct".
  if (!first || typeof first.from !== 'string' || (first.from === 'direct' && now.from !== 'direct')) {
    first = now;
    try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) { /* storage blocked */ }
  }
  window.vtFrom = first;
  // The demo is on another address and cannot read this browser note, so its links carry it.
  ['pointerdown', 'click'].forEach(function (n) {
    document.addEventListener(n, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="https://app.volttracking.app"]');
      if (!a) return;
      var u = new URL(a.href);
      u.searchParams.set('from', first.from);
      if (first.ad) u.searchParams.set('ad', first.ad);
      a.href = u.href;
    }, true);
  });
})();
