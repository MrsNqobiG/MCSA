/* F76: the Claim button on /expert. It loads before the button is drawn, so a press on a slow line shows "Claiming…" and
   cannot be sent twice, whether or not the page's own code has arrived. Without JavaScript the form still posts, and the
   server treats his own repeat claim as his (claimResult): this is comfort, not the guard. It can never stay stuck on a
   live ticket: it comes back after 15 seconds (a lost POST) and when the page returns from the back/forward cache. */
(function () {
  if (window.mcsaClaim) return; // once: a second listener would take the first one's waiting button for a repeat, and block the claim
  window.mcsaClaim = true;
  var FORM = 'form[action="?/claim"]';
  function ready(b) {
    b.disabled = false;
    b.textContent = 'Claim';
    b.removeAttribute('aria-busy');
    if (b.dataset.label) b.setAttribute('aria-label', b.dataset.label);
  }
  addEventListener('submit', function (e) {
    var b = e.target.matches(FORM) && e.target.querySelector('button');
    if (!b) return;
    if (b.disabled) { e.preventDefault(); return; }
    b.dataset.label = b.getAttribute('aria-label') || '';
    b.disabled = true;
    b.textContent = 'Claiming\u2026';
    b.setAttribute('aria-label', 'Claiming\u2026');
    b.setAttribute('aria-busy', 'true');
    setTimeout(function () { ready(b); }, 15000);
  }, true);
  addEventListener('pageshow', function (e) {
    if (e.persisted) document.querySelectorAll(FORM + ' button').forEach(ready);
  });
})();
