/* L423 / R1: the light/dark choice, applied before first paint (no flash of the wrong theme). Same-origin, so the CSP
   keeps script-src 'self'. Light is the default (operator, 11 Nov); only a remembered "dark" changes it. With JavaScript
   off this never runs and the page stays light. Kept on this phone only; log-out clears it with everything. */
try { if (localStorage.getItem('mcsa.theme.v1') === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); } catch (e) { /* storage blocked: light */ }
/* R3: his phone mode, before first paint too, so no photograph is requested outside Best experience (the default). */
try { var m = localStorage.getItem('mcsa.mode.v1'), x = JSON.parse(localStorage.getItem('mcsa.mix.v1') || 'null'); if (x) { m = x.mark; if (x.still) document.documentElement.setAttribute('data-still', ''); } /* ST-02: his own mix */ if (m === 'offline' || m === 'saver') document.documentElement.setAttribute('data-mode', m); } catch (e) { /* storage blocked: Best experience */ }
/* L893: Home's photo is asked for here, by the first script of all, in Best experience only. hero-boot.js, after the style files, asks for it
   too late: the words were drawn and the photo came after them, behind the app's code. tests/unit/hero-first.test.ts keeps the address right. */
try { if (location.pathname === '/' && !/[?&]screen=(?!home(&|$))/.test(location.search) && !document.documentElement.hasAttribute('data-mode')) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.type = 'image/avif'; l.setAttribute('fetchpriority', 'high'); l.href = '/look/today.avif?v=254843cca4'; document.head.appendChild(l); } } catch (e) { /* nothing: the CSS still loads it */ }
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
