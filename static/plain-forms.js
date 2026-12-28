/* F215 (N80): some pages send their forms the browser's own way. With no signal that swaps the page for the
   browser's error page, and what was typed can be gone. So a press first asks MCSA for a sign of life (a few hundred bytes).
   An answer, any answer: the form goes as it always did. None in 8 seconds: nothing is sent, the page stays, and it says so.
   Once a form is on its way, a second press does nothing until the next page is here, or 10 seconds have gone (F393).
   Without this file the form still works. */
(function () {
  if (window.mcsaPlainForms) return; // the app can add this file again when he comes back to a page: one listener only
  window.mcsaPlainForms = true;
  var alive = false, asking = false, going = 0;
  window.addEventListener('pageshow', function (e) { if (e.persisted) { going = 0; document.querySelectorAll('[aria-busy]').forEach(function (b) { b.removeAttribute('aria-busy'); }); } }); // he came back to this page
  document.addEventListener('submit', function (e) {
    var form = e.target, by = e.submitter, was = form.querySelector('[data-no-answer]');
    // only while a page that asked for this is open (PlainForms.svelte): a help form is never held up
    if (alive || e.defaultPrevented || !document.querySelector('meta[name="plain-forms"]') || (form.getAttribute('method') || '').toLowerCase() !== 'post' || !form.requestSubmit || !window.AbortSignal || !AbortSignal.timeout) return;
    e.preventDefault();
    if (asking || Date.now() < going) return;
    asking = true;
    if (was) was.remove();
    // "Saved." from the press before says nothing about this one
    document.querySelectorAll('main [role="status"]').forEach(function (s) { if (/^\s*(Saved|Sent|Done)\b/.test(s.textContent)) { s.textContent = ''; s.hidden = true; } });
    if (by) by.setAttribute('aria-busy', 'true');
    var free = function () { if (by) by.removeAttribute('aria-busy'); }, over = function () { asking = false; };
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(function () {
      over(); going = Date.now() + 10000; setTimeout(free, 10000); alive = true; form.requestSubmit(by); alive = false;
    }, function () {
      over(); free();
      var p = document.createElement('p');
      p.className = 'box'; p.setAttribute('role', 'alert'); p.setAttribute('data-no-answer', '');
      p.textContent = 'This needs signal. Nothing was sent. What you filled in is still here. Press it again when you have signal.';
      form.append(p);
    });
  });
})();
