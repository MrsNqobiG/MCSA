/* L423 / R1: the light/dark choice, applied before first paint (no flash of the wrong theme). Same-origin, so the CSP
   keeps script-src 'self'. Light is the default (operator, 11 Nov); only a remembered "dark" changes it. With JavaScript
   off this never runs and the page stays light. Kept on this phone only; log-out clears it with everything. */
try { if (localStorage.getItem('mcsa.theme.v1') === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); } catch (e) { /* storage blocked: light */ }
/* R3: his phone mode, before first paint too, so no photograph is requested outside Best experience (the default). */
try { var m = localStorage.getItem('mcsa.mode.v1'); if (m === 'offline' || m === 'saver') document.documentElement.setAttribute('data-mode', m); } catch (e) { /* storage blocked: Best experience */ }
/* L742: Calm screen, before first paint too, or the first screen eases in for a man who asked for no motion. */
try { var a = JSON.parse(localStorage.getItem('mcsa.access.v1') || 'null'); if (a && a.calm === true) { document.documentElement.setAttribute('data-access-calm', ''); setTimeout(function () { document.documentElement.setAttribute('data-slow', ''); }, 12000); /* F65: src/app.html */ } } catch (e) { /* storage blocked or unreadable: the app's defaults */ }
