/* F63 (operator, 23 Dec): "I'm not safe right now" pressed before the app's code is running. The browser's own form opens
   the numbers (F61). If someone was signed in on this phone, this first keeps a note of the time, so the app can ask him
   when he comes back. Until it is encrypted the press is held only in this page's memory, for at most 0.3 seconds, and the
   numbers never wait longer than that. Nothing is sent from here. offline-queue.js takeEarlyTap() reads it. */
(function () {
  var used = false;
  var done = function (r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); };
  function keep() {
    var list = indexedDB.databases ? indexedDB.databases() : Promise.resolve([{ name: 'mcsa-queue' }]);
    return list.then(function (dbs) {
      if (!dbs.some(function (d) { return d.name === 'mcsa-queue'; })) return; // nobody signed in here: nothing is made
      var open = indexedDB.open('mcsa-queue');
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
