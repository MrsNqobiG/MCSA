/* L909e/L909i/L909o (crisis path, class A): registers the worker that keeps the offline crisis card.
   - A plain same-origin script (CSP script-src 'self'), written in ES5 (operator floor: "anything with service workers").
   - Loaded `async` in <head> before Kit's stylesheets and chunks: it never blocks the page, and a stalled request for
     THIS file cannot hide the page or its help link (L909o).
   - Registers at once, waiting for no page event: 'load' or DOMContentLoaded can be held back by one stalled request
     (L909i, measured). It does not depend on the app bundle at all.
   - Classic first (Kit 3 would force a module worker, which browsers without module workers refuse); retried as a module
     only when classic fails (Kit 3's dev server serves the worker as a module). Kit's own registration is off.
   - Cost: the worker's install competes with the first page load for data; keeping the card comes first. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  function register() {
    navigator.serviceWorker.register('/service-worker.js')['catch'](function () {
      navigator.serviceWorker.register('/service-worker.js', { type: 'module' })['catch'](function () { /* /help is still served by the server */ });
    });
  }
  register();
})();
