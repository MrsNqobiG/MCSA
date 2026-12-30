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
/* L742: Calm screen, before first paint too, or the first screen eases in for a man who asked for no motion. */
try { var a = JSON.parse(localStorage.getItem('mcsa.access.v1') || 'null'); if (a && a.calm === true) { document.documentElement.setAttribute('data-access-calm', ''); setTimeout(function () { document.documentElement.setAttribute('data-slow', ''); }, 12000); /* F65: src/app.html */ } } catch (e) { /* storage blocked or unreadable: the app's defaults */ }
