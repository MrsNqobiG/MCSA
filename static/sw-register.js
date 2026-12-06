/* L909e (crisis path, class A): registers the worker that keeps the offline crisis card. A plain same-origin script
   (CSP script-src 'self'), written in ES5, loaded `async` in <head> BEFORE Kit's stylesheets and chunks (L909o: never
   render-blocking — a stalled request for THIS file must not hide the page and its help link), and it registers at once (L909i: waiting for 'load' — or even DOMContentLoaded, which a deferred script and a hung stylesheet
   both delay — let one stalled request hold the card back). It does NOT depend on the app bundle at all. Cost: the
   worker's install competes with the first page load for data; keeping the crisis card comes first. Kit 3 would register the worker as an ES MODULE (forced), which browsers with
   service workers but no module workers refuse; this registers it as a CLASSIC worker (operator, 30 Nov: "anything with
   service workers"). Kit 3's DEV server serves the worker as a module, so a classic registration that fails is retried
   as a module (production's classic registration succeeds first). Kit's own registration is off (vite.config.ts). */
(function () {
  if (!('serviceWorker' in navigator)) return;
  function register() {
    navigator.serviceWorker.register('/service-worker.js')['catch'](function () {
      navigator.serviceWorker.register('/service-worker.js', { type: 'module' })['catch'](function () { /* /help is still served by the server */ });
    });
  }
  register();
})();
