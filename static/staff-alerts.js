// SG4: turns this browser's alerts on for the staff member signed in at /expert/alerts. Asks for permission only on his tap.
// Loaded by that page alone, and never kept by the service worker.
(() => {
  const form = document.getElementById('add');
  if (!form) return;
  const button = form.querySelector('button');
  const say = (t) => { document.getElementById('say').textContent = t; };
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    button.disabled = true;
    say(/iPhone|iPad/.test(navigator.userAgent) ? 'On an iPhone, add MCSA to the Home Screen first. The steps are below.' : 'This browser cannot get alerts. Use Chrome, Firefox or Safari.');
    return;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    button.disabled = true;
    say('One moment…');
    try {
      if ((await Notification.requestPermission()) !== 'granted') { say('Notifications are blocked for MCSA on this phone. Allow them in the browser settings, then try again.'); return; }
      await navigator.serviceWorker.register('/service-worker.js');
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 20000))]);
      // always a fresh address: one the push service has dropped would otherwise be handed back
      const old = await reg.pushManager.getSubscription();
      if (old) { form.elements.old.value = old.endpoint; await old.unsubscribe(); }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: form.dataset.key });
      form.elements.subscription.value = JSON.stringify(sub);
      form.submit();
    } catch { say('That did not work. Check your signal and try again.'); } finally { button.disabled = false; }
  });
})();
