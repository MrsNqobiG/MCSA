/* F333: his messages with the on-call professional (/care). The browser's own way of sending a form swaps the page for its error page when there is no
   signal: the numbers go, and his words can go with them. So this sends the same form itself and stays on the page. Nothing is asked first, none of his
   words are kept on the phone, and "Sent." is only ever the server's own word. Without this file the forms work the browser's way. The lines are in Body.svelte. */
(function () {
  var start = document.getElementById('messages'), main = start && start.parentNode;
  if (!main || !window.fetch || !window.AbortController || !window.DOMParser || !window.URLSearchParams) return;
  var turn = 0, going = '';
  var box = function (at) { return at.querySelector('textarea[name="text"]'); };
  var hidden = function (at, name) { var b = box(at); return b && b.form.querySelector('[name="' + name + '"]'); };
  var whose = function (at) { var i = hidden(at, 'id'); return i ? i.getAttribute('value') : ''; }; // his request, as the server wrote it

  // Back can fill the box again with what was typed here. It stays only where it was typed for this same request: never in the next man's box
  var mine = function () {
    var how = (performance.getEntriesByType('navigation')[0] || {}).type; // a first open: what stands in the box he has just typed himself
    var b = box(main), was = history.state && history.state.care, now = whose(main);
    if (how !== 'navigate' && b && b.value !== b.defaultValue && was !== now) b.value = b.defaultValue;
    try { history.replaceState(Object.assign({}, history.state, { care: now }), ''); } catch (x) { /* the browser refuses: then nothing is known, and the box is emptied */ }
  };
  if (document.readyState === 'complete') setTimeout(mine); else addEventListener('load', function () { setTimeout(mine); });

  var line = function (what) { return document.querySelector('[data-say="' + what + '"]').textContent; };
  var tell = function (t) { document.querySelector('[data-care-heard]').textContent = t; }; // read out by a screen reader, wherever the focus is
  function say(form, what) {
    var old = main.querySelector('[data-care-said]'), p = document.createElement('p'), a = document.createElement('a'); if (old) old.remove();
    p.className = 'box'; p.setAttribute('data-care-said', ''); p.textContent = line(what) + ' ';
    a.href = '#numbers'; a.textContent = line('numbers'); p.append(a); form.append(p); tell(line(what));
  }

  /** the server's new page: everything under the numbers is taken over. The numbers themselves are never touched. */
  function show(page, sent, name) {
    var b = box(main), typed = b ? b.value : '', ref = b && hidden(main, 'ref').value, writing = b && document.activeElement === b, from = page.getElementById('messages');
    while (start.nextSibling) start.nextSibling.remove();
    while (from.nextSibling) main.append(document.adoptNode(from.nextSibling));
    var n = box(main), result = main.querySelector('#messages ~ [role="alert"], #messages ~ [role="status"]'), done = sent !== null && result && result.getAttribute('role') === 'status';
    var left = typed !== sent; // words he typed since he pressed Send, or has not sent at all
    if (n) { if (left) n.value = typed; if (!done) hidden(main, 'ref').value = ref; } // not known to be sent: the same words keep their one reference
    else if (left && typed.trim()) { var p = document.createElement('p'); p.className = 'msg'; p.textContent = typed; start.after(p); } // signed out: what he wrote stays on the screen
    tell(result ? result.textContent : line('checked'));
    var to = writing && n ? n : Array.prototype.find.call(main.querySelectorAll('#messages ~ form button'), function (x) { return x.textContent === name; }); // the focus stays where it was
    if (!to) { start.tabIndex = -1; to = start; }
    to.focus({ preventScroll: true }); if (to !== n) start.scrollIntoView();
  }

  document.addEventListener('submit', function (e) {
    var form = e.target; if (!main.contains(form) || e.defaultPrevented) return;
    var url = new URL(form.action), is = form.method === 'post', data = new URLSearchParams(new FormData(form)), words = data.get('text');
    if (e.submitter && e.submitter.name) data.append(e.submitter.name, e.submitter.value);
    var kind = words !== null ? 'send' : is ? 'close' : 'check', press = kind + data, ctrl = new AbortController();
    if (!is) url.search = data;
    var mineNow = ++turn;
    if (going === press) { turn--; e.preventDefault(); return; } // the very same press is on its way
    var name = e.submitter ? e.submitter.textContent : '', slow, end = setTimeout(function () { ctrl.abort(); }, 60000);
    var answer = fetch(url, { method: is ? 'POST' : 'GET', body: is ? data : undefined, headers: { accept: 'text/html' }, cache: 'no-store', signal: ctrl.signal });
    e.preventDefault(); going = press; say(form, kind === 'send' ? 'sending' : 'asking');
    slow = setTimeout(function () { if (mineNow === turn) { going = ''; say(form, 'slow'); } }, 8000); // from here he may press again: the same words are stored once
    answer.then(function (r) { return r.text(); }).then(function (t) {
      var page = new DOMParser().parseFromString(t, 'text/html');
      if (!page.querySelector('main > #messages')) throw new Error('not our page');
      if (mineNow !== turn) return;
      if (page.querySelector('[data-down]') && !box(page)) throw new Error('nothing could be read');
      // somebody else is signed in now: his page is not put here, and nothing of this one goes to him
      if (!page.querySelector('main a[href="/signin"]') && whose(page) !== whose(main)) { going = ''; return say(form, 'other'); }
      going = ''; show(page, words, name);
    }).catch(function () { if (mineNow === turn) { going = ''; say(form, kind + '-unknown'); } }).then(function () { clearTimeout(slow); clearTimeout(end); });
  });
})();
