// X-12 (L1156): on staff pages only (hooks.server.ts puts it there). Warns before a sign-in ends because nobody uses it, and clears the
// page when it has. The server decides; this only asks it. Plain script: no build, nothing for a member's phone to save. ⟦COPY-UNREVIEWED⟧
(function () {
  var me = document.currentScript, warn = Number(me.dataset.warn), left = Number(me.dataset.left);
  var ends = Date.now() + left * 1000, told = Date.now(), bar = null, timer = 0, asking = false, URL_ = '/api/staff/still-here';
  if (!left) return;

  function ask(method) {
    return fetch(URL_, { method: method, signal: AbortSignal.timeout(8000) }).then(function (r) {
      if (r.status === 401 || r.status === 403) return 0; // ended already
      if (!r.ok) throw new Error('no answer');
      return r.json().then(function (b) { return b.left; });
    });
  }
  function gone() { location.replace('/session-expired?next=' + encodeURIComponent(location.pathname + location.search)); }
  function plan() {
    clearTimeout(timer);
    var s = (ends - Date.now()) / 1000;
    timer = setTimeout(look, Math.max(1000, (s > warn ? s - warn : s) * 1000));
  }
  function set(l) {
    if (l === null) { hide(); ends = Date.now() + left * 1000; } // on call now: nothing ends; ask again later
    else if (l <= 0) return gone();
    else { ends = Date.now() + l * 1000; if (l <= warn) show(); else hide(); }
    plan();
  }
  /** near the end by this page's clock: another tab may have been used, so the server says */
  function look() {
    if (asking) return;
    asking = true;
    ask('GET').then(set, function () { if (Date.now() >= ends) gone(); else { show(); plan(); } }).then(function () { asking = false; });
  }
  /** any key, tap or scroll counts, so somebody using one switch needs only one press */
  function here(force) {
    if (!force && Date.now() - told < (bar ? 5000 : 60000)) return;
    told = Date.now();
    ask('POST').then(set, function () {});
  }
  /** a line at the foot of the page, not over it: it never takes the focus or covers the way to help */
  function show() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'staff-idle'; bar.setAttribute('role', 'alert');
    bar.style.cssText = 'position:sticky;bottom:0;z-index:5;box-sizing:border-box;padding:14px 16px;background:var(--t-bg,var(--white));color:var(--t-text,var(--ink));border-top:2px solid var(--t-text,var(--ink));font:16px/1.45 system-ui,sans-serif';
    var p = document.createElement('p'), b = document.createElement('button');
    p.style.cssText = 'margin:0 auto 10px;max-width:480px';
    p.textContent = 'Are you still there? You will be signed out in about ' + (warn >= 120 ? Math.round(warn / 60) + ' minutes' : '1 minute') + '. Anything you typed on this page will be lost.';
    b.type = 'button'; b.textContent = 'Stay signed in';
    b.style.cssText = 'display:block;width:100%;max-width:480px;min-height:48px;margin:0 auto;border:0;border-radius:3px;background:var(--t-text,var(--ink));color:var(--t-bg,var(--white));font:700 16px/1.2 system-ui,sans-serif';
    b.addEventListener('click', function () { here(true); });
    bar.append(p, b); (document.querySelector('.lk-page') || document.body).append(bar); // inside the page: its light or dark colours
  }
  function hide() { if (bar) { bar.remove(); bar = null; } }

  ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove'].forEach(function (e) { addEventListener(e, function () { here(false); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') look(); }); // a sleeping phone stops the clock
  addEventListener('pageshow', function (e) { if (e.persisted) look(); });
  plan();
})();
