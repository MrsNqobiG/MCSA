<script lang="ts">
  import '../lib/generated/tokens.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { version } from '$app/env';
  import { readParts } from '$lib/phone-mode.js';
  import { owes, settleOut } from '$lib/log-out-owed.js';
  import { beginClearing, finishClearing, seenHere } from '$lib/private-wipe.js';
  import { ACCESS_STORE, load, applyToDocument } from '$lib/access-prefs.js';
  let { children } = $props();

  // F42 (N38): a log-out that is not finished is finished first. Never while he signs in: that ends it, and nothing may take his codes
  // or what he types. The app page clears the phone; it and this share one request.
  // L795: a clearing that had not begun begins on the first page opened, before the next man can keep anything; what it wrote down is
  // deleted from whatever page he is on. He is not sent anywhere for it, unless nobody has signed in since.
  if (typeof window !== 'undefined') {
    const app = location.pathname === '/', signing = /^\/(signin|recover|mfa)/.test(location.pathname);
    const help = /^\/help(\/|$)/.test(location.pathname); // F131: nothing takes a man off a help page; the log-out is still finished, quietly
    const newMan = document.cookie.includes('mcsa_named='), began = !help && beginClearing() === true;
    void finishClearing();
    if (began && !app && !signing && !newMan) location.replace('/');
    else if (!signing && owes('o')) {
      let typed = false;
      addEventListener('input', () => { typed = true; }, { once: true });
      void settleOut().then(() => { if (!app && !help && !typed && !owes('o')) location.reload(); }); // this page may have asked before he was out
    } else if (!app && !signing && !help && owes('s')) {
      // a log-out that was stopped, and MCSA may have ended his sign-in all the same: then the first page finishes it
      void fetch('/api/me', { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((me) => { if (me?.signedIn === false) location.replace('/'); }).catch(() => {});
    }
  }

  // F280: whose page this is, from the moment it opens. Not on the app's own page: he can sign up there, and it sees to a log-out by itself
  // (+page.svelte does the same as he leaves it for another page without a reload).
  if (typeof window !== 'undefined' && location.pathname !== '/') seenHere();

  onMount(() => { try { if (localStorage.getItem('mcsa.pin.v1')) void import('$lib/pin-gate.svelte.js').then((m) => m.watch()).catch(() => {}); } catch { /* storage blocked: no PIN */ } }); // N4

  // F24: a new version took over while this page was open (N82), or the help card this phone had kept is gone (N83).
  let bar: Promise<typeof import('$lib/app-notice')> | undefined;
  const ready = () => (bar ??= import('$lib/app-notice'));
  const tell = (kind: 'update' | 'cleared' | 'install' | 'refused' | 'battery') => ready().then((m) => m.tell(kind)).catch(() => { bar = undefined; });
  onMount(() => {
    const sw = navigator.serviceWorker, KEPT = 'mcsa.kept.v1';
    if (!sw) return;
    const newHere = !sw.controller;
    let first = newHere; // the first worker taking over is not an update
    // F29: a first visit is told what is being saved (ON-03); a later one may be offered the home screen (ON-01)
    const line = document.querySelector<HTMLElement>('[data-saving]');
    if (line && (newHere || owes('w'))) ready().then(async (m) => { if (owes('w')) await m.finishing(line); if (newHere) await m.saving(line); }).catch(() => { bar = undefined; }); // L1118: the last log-out first
    if (!first && !matchMedia('(display-mode: standalone)').matches) {
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) void tell('install');
      else addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); void tell('install'); }, { once: true });
    }
    sw.addEventListener('controllerchange', async () => {
      // pages come from the network first, so this page is often the new version already: then there is nothing to say
      if (!first && !(await caches.has('mcsa-shell-' + version).catch(() => true))) void tell('update');
      first = false;
    });
    // the bar's own code is fetched while the old version's files are still there
    if (!first) sw.getRegistration().then((r) => r?.addEventListener('updatefound', () => { ready().catch(() => { bar = undefined; }); })).catch(() => {});
    // '1' the card was kept; '0' it has gone and he has not closed the bar yet, so he is told again on the next page
    caches.match('/help').then((card) => {
      if (!card && sw.controller) fetch('/help').catch(() => {}); // the worker saves it again as it passes
      const was = localStorage[KEPT];
      if (was === '0' || (!card && was)) { localStorage[KEPT] = '0'; void tell('cleared'); }
      else if (card) localStorage[KEPT] = '1';
    }).catch(() => {});
  });

  // L401: his accessibility settings (N31) take effect on every page, from this phone's storage only (addendum D4).
  // Another tab changing them updates this one; the settings screen dispatches 'mcsa:access' for this tab.
  // N6: a "Sign in" on a page brings him back to that page (without JavaScript it still goes to /signin)
  onMount(() => addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('main a[href="/signin"]');
    if (a && !/^\/($|signin|recover|mfa|goodbye|lock)/.test(location.pathname)) a.href = '/signin?next=' + encodeURIComponent(location.pathname + location.search);
  }, true));

  // ON-20: back from another app for the first time: offer the PIN, once (app-notice.ts sees to whether he may be asked)
  onMount(() => document.addEventListener('visibilitychange', () => {
    try { if (document.visibilityState === 'visible' && !localStorage['mcsa.pin.v1'] && !localStorage['mcsa.pin.offered.v1']) void ready().then((m) => m.offerPin()).catch(() => { bar = undefined; }); } catch { /* storage blocked: a PIN could not be kept */ }
  }));

  // F27: the page's code runs now, so the last button he tapped before it did is tapped for him (static/theme-boot.js)
  const EARLY_MS = 10_000; // older than this, he has given up on it
  onMount(() => {
    const w = window as unknown as { mcsaEarly?: (e: Event) => void; mcsaTap?: { b: HTMLButtonElement; at: number; was: string | null; live: boolean } | null; mcsaAwake?: boolean };
    // a tap made while the code was starting is next in line and works by itself: then the older one is forgotten. A switch
    // that turned out to be set the other way than the page first showed is left as it is.
    setTimeout(() => {
      if (w.mcsaEarly) removeEventListener('click', w.mcsaEarly, true);
      const tap = w.mcsaTap; w.mcsaTap = null;
      if (tap && !tap.live && performance.now() - tap.at < EARLY_MS && tap.b.isConnected && tap.was === (tap.b.getAttribute('aria-checked') || tap.b.getAttribute('aria-pressed'))) tap.b.click();
    });
    w.mcsaAwake = true;
  });

  onMount(() => {
    document.documentElement.dataset.ready = ''; // F65: the code is running, so src/app.html stays quiet
    const apply = () => applyToDocument(load());
    apply();
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === ACCESS_STORE) apply(); };
    addEventListener('storage', onStorage);
    addEventListener('mcsa:access', apply);
    return () => { removeEventListener('storage', onStorage); removeEventListener('mcsa:access', apply); };
  });

  // F30: a block, mute, report (F30) or post (F32) that had no signal waits on this phone; it goes from whatever page he is on: when a page
  // opens, when signal or the app comes back, and three more times, further and further apart
  onMount(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined, last = -Infinity;
    const waits = () => { try { return localStorage.getItem('mcsa.later.v1') !== null; } catch { return false; } };
    const later = (_e?: unknown, opened = false) => {
      if (document.visibilityState !== 'visible' || !waits() || performance.now() - last < 5000) return;
      last = performance.now(); clearTimeout(timer);
      void import('$lib/post-store').then((m) => m.sendAll(fetch, opened || readParts().live)).catch(() => false).then((refused) => { dispatchEvent(new Event('mcsa:sent')); if (refused) void tell('refused'); else if (waits() && tries < 3) timer = setTimeout(later, 60_000 * 5 ** tries++); });
    };
    const signal = () => { last = -Infinity; tries = 0; later(); };
    const soon = () => { tries = 0; clearTimeout(timer); timer = setTimeout(later, 60_000); }; // something new waits: a slow line gives no sign when it is better
    addEventListener('mcsa:later', soon);
    // F44: in Battery saver a post waits for him to open the app; what keeps him safe never does
    const back = () => later(undefined, true);
    back(); addEventListener('online', signal); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(timer); removeEventListener('mcsa:later', soon); removeEventListener('online', signal); document.removeEventListener('visibilitychange', back); };
  });

  onMount(() => { try { if (sessionStorage.getItem('mcsa.tour.v1')) void import('$lib/tour').then((m) => m.show()).catch(() => {}); } catch { /* storage blocked: no tour */ } }); // ON-30

  // F44: Offline-ready saves the calm tools ahead, once the page has settled; and a low battery is offered Battery saver (ST-03)
  onMount(() => {
    const ahead = () => { if (readParts().ahead) void navigator.serviceWorker?.ready.then(() => import('$lib/save-ahead')).then((m) => m.saveAhead()).catch(() => {}); };
    // ON-24: the day he was last on Home, and nothing else; log-out takes it away
    const back = () => { try { const day = new Date().toDateString(), was = localStorage['mcsa.day.v1']; if (location.pathname !== '/') return; localStorage['mcsa.day.v1'] = day; if (was && was !== day) void ready().then((m) => m.welcomeBack()).catch(() => { bar = undefined; }); } catch { /* storage may be blocked */ } };
    const t = setTimeout(() => { back(); ahead(); if ('getBattery' in navigator) void import('$lib/battery').then((m) => m.whenLow(() => tell('battery'))).catch(() => {}); }, 3000);
    // ST-17 (L1128): only when he switched it on, this hour's signal is noted on this phone, and an hour before a usual drop the tools are saved
    const hour = () => { try { if (document.visibilityState !== 'visible' || localStorage['mcsa.signal.v1'] === undefined) return; } catch { return; }
      void import('$lib/dead-zone.js').then((m) => { m.noteSignal(navigator.onLine); if (navigator.onLine && m.dropsSoon(m.readDays() ?? {})) void navigator.serviceWorker?.ready.then(() => import('$lib/save-ahead')).then((a) => a.saveAhead()).catch(() => {}); }).catch(() => {}); };
    const h = setTimeout(hour, 3000), again = ['online', 'offline'];
    for (const e of again) addEventListener(e, hour); document.addEventListener('visibilitychange', hour);
    // again when signal is back, and after an update, which clears what the last version saved
    const sw = navigator.serviceWorker;
    addEventListener('mcsa:mode', ahead); addEventListener('online', ahead); sw?.addEventListener('controllerchange', ahead);
    return () => { clearTimeout(h); for (const e of again) removeEventListener(e, hour); document.removeEventListener('visibilitychange', hour); clearTimeout(t); removeEventListener('mcsa:mode', ahead); removeEventListener('online', ahead); sw?.removeEventListener('controllerchange', ahead); };
  });
</script>

{@render children()}
