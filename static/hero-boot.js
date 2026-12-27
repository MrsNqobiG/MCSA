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
/* The first page's logo moment (NameReveal.svelte, operator 25 Dec) is CSS and needs no script to play or to finish. This only
   ends it early, on a tap or a key, and keeps it from playing twice in one visit: coming back finds the finished name.
   Kept for this tab only (sessionStorage), and it says nothing about him. */
try {
  if (location.pathname === '/' && !/[?&]screen=(?!landing)/.test(location.search)) {
    if (sessionStorage.getItem('mcsa.hi')) document.documentElement.setAttribute('data-hi', 'done');
    else sessionStorage.setItem('mcsa.hi', '1');
  }
} catch (e) { /* storage blocked: it plays again */ }
['pointerdown', 'keydown'].forEach(function (n) {
  addEventListener(n, function () {
    var at = document.querySelector('.landing');
    if (at && at.getAnimations) at.getAnimations({ subtree: true }).forEach(function (a) { if (a.animationName) a.updatePlaybackRate(8); });
  }, { passive: true });
});
/* ST-24 (L1120): he picked the plain name and icon (/settings/app-icon), so what his phone adds to the home screen is that one. */
try {
  if (localStorage.getItem('mcsa.icon.v1') === 'plain') document.querySelector('link[rel="manifest"]').href = '/plain.webmanifest';
} catch (e) { /* storage blocked: nothing was picked */ }
