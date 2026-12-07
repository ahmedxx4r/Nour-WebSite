// Browser side of the Meta pixel + Conversions API setup.
// Place at /meta-track.js next to index.html. Load it in <head> after the config line:
//   <script>window.META_TRACK={pixelId:'YOUR_PIXEL_ID'};</script>
//   <script src="/meta-track.js" defer></script>
// Every event goes to the pixel and to /api/meta-capi with the same event_id,
// so Meta counts it once.

(function () {
  var cfg = window.META_TRACK || {};
  var pixelId = cfg.pixelId || '2287861135121260';
  if (!pixelId) { return; }
  var capiEndpoint = cfg.capiEndpoint || '/api/meta-capi';

  /* Meta base code */
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
    n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  window.fbq('init', pixelId);

  function uuid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'ev-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  }

  function cookie(name) {
    var match = document.cookie.match(new RegExp('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)'));
    return match ? decodeURIComponent(match[2]) : undefined;
  }

  function sendServer(eventName, eventId, customData) {
    try {
      fetch(capiEndpoint, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_name: eventName,
          event_id: eventId,
          event_source_url: window.location.href,
          custom_data: customData || {},
          fbp: cookie('_fbp'),
          fbc: cookie('_fbc')
        })
      }).catch(function () {});
    } catch (e) { /* never break the page */ }
  }

  function track(eventName, customData) {
    var eventId = uuid();
    window.fbq('track', eventName, customData || {}, { eventID: eventId });
    sendServer(eventName, eventId, customData);
  }

  window.metaTrack = track;

  /* PageView, both copies sharing one event_id */
  var pageViewId = uuid();
  window.fbq('track', 'PageView', {}, { eventID: pageViewId });
  sendServer('PageView', pageViewId, {});

  /* Clicks that start a WhatsApp chat count as a Contact */
  document.addEventListener('click', function (event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.tagName === 'A' && node.href && node.href.indexOf('wa.me') !== -1) {
        track('Contact', { content_name: 'whatsapp', content_category: window.location.pathname });
        return;
      }
      node = node.parentNode;
    }
  }, true);
})();
// v1 deployed 2026-12-07
