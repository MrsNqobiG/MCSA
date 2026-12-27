/* F215 (N80): some pages send their forms the browser's own way. With no signal that swaps the page for the
   browser's error page, and what was typed can be gone. So a press first asks MCSA for a sign of life (a few hundred bytes).
   An answer, any answer: the form goes as it always did. None in 8 seconds: nothing is sent, the page stays, and it says so.
   Without this file the form still works. */
(function () {
  if (window.mcsaPlainForms) return; // the app can add this file again when he comes back to a page: one listener only
  window.mcsaPlainForms = true;
  var alive = false, asking = false, later = null; // later: L971, a form he sent with no signal that goes by itself when the signal is back
  addEventListener('online', function () { var f = later; later = null; if (f && f.form.isConnected) f.form.requestSubmit(f.by); });
  document.addEventListener('submit', function (e) {
    var form = e.target, by = e.submitter, was = form.querySelector('[data-no-answer]');
    // only while a page that asked for this is open (PlainForms.svelte): a help form is never held up
    if (alive || e.defaultPrevented || !document.querySelector('meta[name="plain-forms"]') || (form.getAttribute('method') || '').toLowerCase() !== 'post' || !form.requestSubmit || !window.AbortSignal || !AbortSignal.timeout) return;
    e.preventDefault();
    if (asking) return;
    asking = true; later = null;
    if (was) was.remove();
    // "Saved." from the press before says nothing about this one
    document.querySelectorAll('main [role="status"]').forEach(function (s) { if (/^\s*(Saved|Sent|Done)\b/.test(s.textContent)) { s.textContent = ''; s.hidden = true; } });
    if (by) by.setAttribute('aria-busy', 'true');
    var over = function () { asking = false; if (by) by.removeAttribute('aria-busy'); };
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(function () {
      over(); alive = true; form.requestSubmit(by); alive = false;
    }, function () {
      over();
      var p = document.createElement('p');
      p.className = 'box'; p.setAttribute('role', 'alert'); p.setAttribute('data-no-answer', '');
      if (form.hasAttribute('data-later')) later = { form: form, by: by }; // kept in this open page only, never on the phone
      p.textContent = later ? 'Not sent yet. Leave this page open and it goes by itself when your signal is back. Or press it again.' : 'This needs signal. Nothing was sent. What you filled in is still here. Press it again when you have signal.';
      form.append(p);
    });
  });
})();
