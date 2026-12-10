// Counts this page view, and taps on the App Store and Google Play buttons, for
// Vlogmi's own website totals (share.vlogmi.com/api/visit). No cookies and nothing
// kept in the browser; the server keeps only daily totals. Runs on vlogmi.com only.
(function () {
  if (location.hostname !== 'vlogmi.com' || !navigator.sendBeacon) return;
  var query = new URLSearchParams(location.search);
  var tag = query.get('ref') || query.get('utm_source') || undefined;
  function send(extra) {
    var visit = { p: location.pathname, t: tag };
    for (var key in extra) visit[key] = extra[key];
    try { navigator.sendBeacon('https://share.vlogmi.com/api/visit', new Blob([JSON.stringify(visit)], { type: 'text/plain' })); } catch (e) { /* Counting never gets in the way. */ }
  }
  send({ r: document.referrer || undefined });
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link) return;
    var store = /^https:\/\/apps\.apple\.com\//.test(link.href) ? 'ios' : /^https:\/\/play\.google\.com\//.test(link.href) ? 'android' : null;
    if (store) send({ s: store });
  });
})();
