/* L423: the website's dark/light choice, applied before first paint (no flash of the wrong theme). Same-origin, so the
   CSP keeps script-src 'self'. Dark is the default; only a remembered "light" changes it. With JavaScript off this
   never runs and the page stays dark, as on the website. Kept on this phone only; log-out clears it with everything. */
try { if (localStorage.getItem('mcsa.theme.v1') === 'light') document.documentElement.setAttribute('data-theme', 'light'); } catch (e) { /* storage blocked: dark */ }
