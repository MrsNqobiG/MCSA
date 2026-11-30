/* L909e (crisis path, class A): registers the worker that keeps the offline crisis card. A plain same-origin script
   (CSP script-src 'self'), written in ES5 and run on 'load', so it does NOT depend on the app bundle loading, parsing or
   hydrating: a failed or slow app chunk on a cheap phone can no longer stop the card being kept (Kit 2's inline boot
   script was independent in the same way). Kit 3 would register the worker as an ES MODULE (forced), which browsers with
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
  if (document.readyState === 'complete') register(); else window.addEventListener('load', register);
})();
