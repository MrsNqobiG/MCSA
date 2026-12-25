/* F215 (N80): the pages with no app code send their forms the browser's own way. With no signal that swaps the page for the
   browser's error page, and what was typed can be gone. So a press first asks MCSA for a sign of life (a few hundred bytes).
   An answer, any answer: the form goes as it always did. None in 8 seconds: nothing is sent, the page stays, and it says so.
   Without this file the form still works. */
(function () {
  var alive = false, asking = false;
  document.addEventListener('submit', function (e) {
    var form = e.target, by = e.submitter, was = form.querySelector('[data-no-answer]');
    if (alive || e.defaultPrevented || form.method !== 'post' || !form.requestSubmit || !window.AbortSignal || !AbortSignal.timeout) return;
    e.preventDefault();
    if (asking) return;
    asking = true;
    if (was) was.remove();
    if (by) by.setAttribute('aria-busy', 'true');
    var over = function () { asking = false; if (by) by.removeAttribute('aria-busy'); };
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(function () {
      over(); alive = true; form.requestSubmit(by); alive = false;
    }, function () {
      over();
      var p = document.createElement('p');
      p.className = 'box'; p.setAttribute('role', 'alert'); p.setAttribute('data-no-answer', '');
      p.textContent = 'This needs signal. Nothing was sent. What you filled in is still here. Press it again when you have signal.';
      form.append(p);
    });
  });
})();
