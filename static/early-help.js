/* F63 (operator, 23 Dec): "I'm not safe right now" pressed before the app's code is running. The browser's own form opens
   the numbers (F61). If someone was signed in on this phone, this first keeps a note of the time, so the app can ask him
   when he comes back. Until it is encrypted the press is held only in this page's memory, for at most 0.3 seconds, and the
   numbers never wait longer than that. Nothing is sent from here. offline-queue.js takeEarlyTap() reads it. */
(function () {
  var used = false;
  var done = function (r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); };
  /* Firefox: a store still being opened when its page goes stays open to it, and a delete waits. It is written down for this tab before
     the open and crossed off when it answers, so the app empties such a store instead (private-wipe.js, L795). As the page goes it is
     written down for the other tabs too (L1092): the store's name only. */
  function opening(name) {
    var ff = navigator.userAgent.indexOf('Firefox/') > -1, KEY = 'mcsa.leftopen.v1';
    var note = function (on) {
      if (ff) try {
        var l = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(function (n) { return n !== name; });
        if (on) l.push(name);
        if (l.length) sessionStorage.setItem(KEY, JSON.stringify(l)); else sessionStorage.removeItem(KEY);
      } catch (x) { /* storage is blocked */ }
    };
    var had = ff && (sessionStorage.getItem(KEY) || '').indexOf('"' + name + '"') > -1; // an earlier page's: it stays
    if (!had) note(true);
    var r = indexedDB.open(name), over = function () { if (!had) note(false); };
    var gone = function () { try { localStorage.setItem('mcsa.half.' + name, '1'); } catch (x) { /* full or blocked: only this tab knows */ } };
    if (ff) addEventListener('pagehide', gone);
    var answered = function () { over(); removeEventListener('pagehide', gone); };
    r.addEventListener('success', answered); r.addEventListener('error', answered);
    return r;
  }
  /* L826: the last man's queue is still being deleted, so nothing can be kept in it. The note goes beside it: same encryption, a key
     of its own that can't be taken out, and the short hash of the man who has signed in since. Nobody has: nothing is made. */
  function beside() {
    var w = JSON.parse(localStorage.getItem('mcsa.whose.v1') || 'null'), c = /(?:^|; )mcsa_named=([0-9a-f]{16})(?:;|$)/.exec(document.cookie);
    var who = c ? c[1] : w && w.men && w.men[w.now];
    if (!who || localStorage.getItem('mcsa.left.mcsa-queue~1')) return Promise.resolve();
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (k) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify({ at: Date.now(), who: who }))).then(function (ct) {
        var open = opening('mcsa-queue~1');
        open.onupgradeneeded = function () { open.result.createObjectStore('keys'); };
        return done(open).then(function (db) {
          var box = db.transaction('keys', 'readwrite').objectStore('keys');
          box.put(k, 'k');
          return done(box.put({ iv: iv, ct: new Uint8Array(ct) }, 'n')).finally(function () { db.close(); });
        });
      });
    });
  }
  function keep() {
    if (localStorage.getItem('mcsa.left.mcsa-queue')) return beside();
    var list = indexedDB.databases ? indexedDB.databases() : Promise.resolve([{ name: 'mcsa-queue' }]);
    return list.then(function (dbs) {
      if (!dbs.some(function (d) { return d.name === 'mcsa-queue'; })) return; // nobody signed in here: nothing is made
      var open = opening('mcsa-queue');
      open.onupgradeneeded = function () { open.transaction.abort(); };
      return done(open).then(function (db) {
        if (!db.objectStoreNames.contains('keys')) { db.close(); return; } // F163: left open, it would hold up the mending
        var box = db.transaction('keys').objectStore('keys');
        return Promise.all([done(box.get('hint')), done(box.get('k'))]).then(function (r) {
          if (!r[0] || !r[0].tag || !r[1]) return;
          var iv = crypto.getRandomValues(new Uint8Array(12));
          // the tag says whose it is without his name (L309), so it is never put to another man
          var words = new TextEncoder().encode(JSON.stringify({ at: Date.now(), tag: r[0].tag }));
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, r[1], words).then(function (ct) {
            return done(db.transaction('keys', 'readwrite').objectStore('keys').put({ iv: iv, ct: new Uint8Array(ct) }, 'n'));
          });
        }).finally(function () { db.close(); });
      });
    });
  }
  document.addEventListener('submit', function (e) {
    var form = e.target, b = e.submitter, gone = false;
    // e.defaultPrevented: the app is running and has opened HELP itself
    if (used || e.defaultPrevented || form.id !== 'help-now' || !b || b.getAttribute('data-action') !== 'crisisNotSafe' || !window.indexedDB || !window.crypto || !crypto.subtle) return;
    used = true;
    var go = function () { if (!gone) { gone = true; form.submit(); } };
    setTimeout(go, 300);
    e.preventDefault();
    try { keep().then(go, go); } catch (x) { go(); }
  });
})();
