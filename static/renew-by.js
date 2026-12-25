/* PR-09: counts down to "Renew by" on the page of a request he holds. The time itself is in the page without this. It works from
   how long was left when the server drew the page, so a phone with a wrong clock does not count wrong. No network. */
(function () {
  var el = document.querySelector('[data-renew-by]');
  if (!el) return;
  var left = Date.parse(el.getAttribute('data-renew-by')) - Number(el.getAttribute('data-now')), from = performance.now();
  function show() {
    var ms = left - (performance.now() - from), min = Math.ceil(ms / 60000);
    el.textContent = ms <= 0 ? 'That time has passed. Press "Still with him" to see if it is still yours.' : min === 1 ? 'Less than a minute left.' : 'About ' + min + ' minutes left.';
    if (ms > 0) setTimeout(show, 5000);
  }
  show();
})();
