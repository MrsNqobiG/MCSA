/* K3: start the page's hero photograph first, in Best experience only. The hero is a CSS background (Photo.svelte,
   look.css), which a browser finds late and fetches at low priority, behind the app's code. This runs right after the
   page's head: if theme-boot.js left <html> without data-mode (Best experience), it asks for the hero named by
   <meta name="lk-hero"> at high priority. In Offline-ready and Battery saver it does nothing, so no photograph is
   requested. Same-origin, so the CSP keeps script-src 'self'. With JavaScript off this never runs (the CSS still
   loads the hero, later). */
try {
  var h = document.querySelector('meta[name="lk-hero"]');
  if (h && !document.documentElement.hasAttribute('data-mode')) {
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'image'; l.type = 'image/avif'; l.href = h.getAttribute('content') || '';
    l.setAttribute('fetchpriority', 'high');
    if (l.href) document.head.appendChild(l);
  }
} catch (e) { /* nothing: the CSS still loads the hero */ }
