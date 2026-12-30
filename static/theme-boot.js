/* L423 / R1: the light/dark choice, applied before first paint (no flash of the wrong theme). Same-origin, so the CSP
   keeps script-src 'self'. Light is the default (operator, 11 Nov); only a remembered "dark" changes it. With JavaScript
   off this never runs and the page stays light. Kept on this phone only; log-out clears it with everything. */
try { if (localStorage.getItem('mcsa.theme.v1') === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); } catch (e) { /* storage blocked: light */ }
/* R3: his phone mode, before first paint too, so no photograph is requested outside Best experience (the default). */
try { var m = localStorage.getItem('mcsa.mode.v1'), x = JSON.parse(localStorage.getItem('mcsa.mix.v1') || 'null'); if (x) { m = x.mark; if (x.still) document.documentElement.setAttribute('data-still', ''); } /* ST-02: his own mix */ if (m === 'offline' || m === 'saver') document.documentElement.setAttribute('data-mode', m); } catch (e) { /* storage blocked: Best experience */ }
/* L893: Home's photo is asked for here, by the first script of all, in Best experience only. hero-boot.js, after the style files, asks for it
   too late: the words were drawn and the photo came after them, behind the app's code. tests/unit/hero-first.test.ts keeps the address right.
   L1123: only where the page is Home from the start: the first page has no photo, so none is asked for there.
   L1139: there it asks for the emblem of the logo moment instead, the light or the dark one: found with the styles, it came last of all. */
try { if (location.pathname === '/') {
  var home = /[?&]screen=home(&|$)/.test(location.search), D = document.documentElement;
  var pic = home ? (D.hasAttribute('data-mode') ? '' : '/look/room-faith.avif?v=a0d8e31326') : /[?&]screen=(?!landing(&|$))/.test(location.search) ? '' : D.hasAttribute('data-theme') ? '/brand/mcsa-emblem-light.webp' : '/brand/mcsa-emblem.webp';
  if (pic) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.type = home ? 'image/avif' : 'image/webp'; l.setAttribute('fetchpriority', 'high'); l.href = pic; document.head.appendChild(l); }
} } catch (e) { /* nothing: the page still loads it */ }
/* F27: on a slow phone he taps a button before the page's code is running, and nothing happens. The last such tap is
   remembered here (which button, when, and whether it was shown as on; in memory only) and +layout.svelte does it once the
   code runs. A tap on anything else forgets it. Links work without code. Buttons inside a form are not covered. */
addEventListener('click', window.mcsaEarly = function (e) {
  var b = e.target && e.target.closest ? e.target.closest('button') : null;
  window.mcsaTap = b && !b.form ? { b: b, at: performance.now(), was: b.getAttribute('aria-checked') || b.getAttribute('aria-pressed'), live: !!window.mcsaAwake } : null;
}, true);
/* L742, F224: his accessibility settings, before first paint. Many pages (help requests, asking a professional, every staff desk) load
   none of the app's code, so this is the only thing that applies them there. The same answer as toAttributes() in
   src/lib/access-prefs.js: tests/unit/access-boot.test.ts holds the two together. */
try {
  var a = JSON.parse(localStorage.getItem('mcsa.access.v1') || 'null'), h = document.documentElement, put = function (k, v) { h.setAttribute('data-access-' + k, v); };
  if (a && typeof a === 'object' && !Array.isArray(a)) {
    if ([1.15, 1.3, 1.5, 1.75, 2].indexOf(a.textScale) >= 0) { put('text', String(a.textScale)); h.style.setProperty('--access-text', String(a.textScale)); }
    [['spacing', 'wide'], ['lines', 'short'], ['font', 'phone'], ['contrast', 'high']].forEach(function (x) { if (a[x[0]] === x[1]) put(x[0], x[1]); });
    ['calm', 'focus', 'steady'].forEach(function (k) { if (a[k] === true) put(k, ''); });
    if (a.calm === true) setTimeout(function () { document.documentElement.setAttribute('data-slow', ''); }, 12000); /* F65: src/app.html. Not h: hero-boot.js takes that name before this runs (L845) */
  }
} catch (e) { /* storage blocked or unreadable: the app's defaults */ }
/* N4: a man who set a PIN is asked for it before anything of his is drawn. The page is covered where it stands (src/app.html), so
   nothing he typed is lost; "I need help now" is on the cover from the first moment, without the app's code. /help never loads
   this file, and the pages in OPEN and the app's own two help screens are never covered. src/lib/pin-gate.svelte.js does the rest. */
try { (function () {
  var d = document.documentElement, T = sessionStorage, OPEN = /^\/(help|worried|signin|recover|mfa|goodbye)(\/|$)/;
  var fresh = /(^|; )mcsa_in=1/.test(document.cookie); /* he has just signed in with his passphrase or a code: read once, PIN or no PIN */
  if (fresh) document.cookie = 'mcsa_in=; path=/; max-age=0; secure; samesite=strict';
  if (!localStorage.getItem('mcsa.pin.v1')) return;
  if (fresh) { T.setItem('mcsa.open.v1', '1'); T.removeItem('mcsa.left.v1'); }
  if (OPEN.test(location.pathname)) d.setAttribute('data-open', '');
  if (location.pathname === '/' && /[?&]screen=(crisis|help)(&|$)/.test(location.search)) d.setAttribute('data-on-help', '');
  window.mcsaLock = function () {
    T.removeItem('mcsa.open.v1'); T.removeItem('mcsa.left.v1'); d.setAttribute('data-locked', '');
    var wait = new MutationObserver(put); wait.observe(d, { childList: true }); put(); // the body may not have been read yet
    function put() {
      if (!document.body) return;
      wait.disconnect();
      if (document.getElementById('locked')) return;
      var box = document.createElement('div'), help = document.createElement('a'), nav = document.createElement('nav'), here = document.createElement('div');
      box.id = 'locked'; help.href = '/help'; help.textContent = 'I need help now'; here.id = 'locked-pin'; here.textContent = 'MCSA is locked on this phone. One moment\u2026';
      nav.setAttribute('aria-label', 'Help now'); nav.appendChild(help); box.appendChild(nav); box.appendChild(here); document.body.appendChild(box);
    }
  };
  var left = +T.getItem('mcsa.left.v1');
  if (!T.getItem('mcsa.open.v1') || (left && Date.now() - left > 60000)) window.mcsaLock();
})(); } catch (e) { /* storage blocked: no PIN can be kept either */ }
