<!-- F26: a screen in the phone that most men never open (staff, joining as a professional, booking), fetched only when it
     is opened, so a first visit does not pay for it. While it comes, and if it does not, he has Back and Help. F901: and Settings on Profile, his way to Log out. -->
<script>
  import '$lib/look/look.css';
  import { shared, LIST } from './late-shared.js';
  /** @type {{ load: () => Promise<{ default: import('svelte').Component<{ v: Record<string, unknown> }> }>, v: Record<string, unknown> & { back: () => void, goSettings: () => void, helpNow: () => void, screenId: string, unsentIn: string, askSent: boolean, personWaits?: () => string, askAgain: () => void, quiet: () => boolean, keepDraft: () => Promise<boolean> } }} */
  let { load, v } = $props();
  const sleep = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));
  // his finger is on Help or Back as the screen arrives: it waits until he lets go, or the tap would be lost with the button
  const settled = async () => { while (document.querySelector('.wait :active')) await sleep(50); };
  /** MCSA was opened on this page: its files all come at once, for asking in turn makes him wait longer. If one is lost his tap opens MCSA again */
  let direct = typeof location !== 'undefined' && new URLSearchParams(location.search).get('screen') === v.screenId;
  const late = () => Promise.race([(direct ? load() : shared().then(load)).then(async (m) => { await settled(); return m; }), new Promise((_, no) => setTimeout(() => no('slow'), 12_000))]);
  let screen = $state(late()), why = $state('');
  let gone = false, tried = false, opening = false, leaving = false;
  $effect(() => () => { gone = true; if (leaving) window.stop(); }); // he tapped Back or Help while MCSA was opening again: it does not
  const url = $derived('/?screen=' + (LIST[v.screenId] ?? v.screenId));
  /** opening again brings a page of ours, not the browser's own error page. Sooner than the offline worker gives up on a page (6 s) */
  const answers = () => fetch(url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false);
  const waits = () => v.personWaits?.() ?? '';
  /** In place. Twice, the second once the server is known to be there; only then is the file gone for this page (an old page after an update, or
   *  one the browser won't ask for again), and MCSA opens again: never while a request for a person, or words he has not sent, would go with it. */
  const again = async () => {
    const had = waits(); // answered while he waits here: he is told before anything opens
    let busy = !v.quiet(); // the same for anything else he sent: its answer may be a notice on this page
    why = ''; opening = tried = true; direct = false;
    try {
      for (let n = 0; n < 2; n++) try { const M = await late(); if (waits() === 'asked') v.askAgain(); return M; } catch (e) { if (gone || !(await answers())) throw e; if (e === 'slow') break; } // one that hangs is never asked for again in this page
      busy ||= !v.quiet();
      for (let n = 0; !v.quiet() && !gone && n < 240; n++) await sleep(50); // what he sent, or pressed, is still on its way
      const draft = await Promise.race([v.keepDraft(), sleep(4000)]);
      await settled();
      if (gone) return new Promise(() => {});
      why = waits() || had || (v.unsentIn || !draft ? 'words' : busy || !v.quiet() ? 'busy' : ''); // busy: the answer may be a notice on this page, so he reads it first
      if (why === 'asked') v.askAgain();
      if (why) throw new Error('held');
      leaving = true;
      location.assign(url);
      await sleep(12_000);
      if (gone) return new Promise(() => {}); // stopped already: nothing he does since is cut off
      window.stop(); // it never came: nothing takes him away later
      throw new Error('not opened');
    } finally { opening = leaving = false; }
  };
  const line = $derived(why === 'asked' || why === 'question' ? waits() || (v.askSent ? 'gone' : 'no') : why);
  // while MCSA may be opening again, or he has a request for a person on this page, Help is the numbers in the app: no other page, so nothing can
  // overtake it, or end the one that sends. Only until the screen has come: after that, Help is as it always was
  $effect(() => {
    const help = (/** @type {Event} */ e) => { if ((opening || waits() || line === 'gone') && document.querySelector('.wait') && /** @type {Element} */ (e.target).closest('a[href="/help"]')) { e.preventDefault(); v.helpNow(); } };
    document.addEventListener('click', help, true);
    return () => document.removeEventListener('click', help, true);
  });
  const back = (/** @type {HTMLElement} */ b) => { if (tried && document.activeElement === document.body) b.focus({ preventScroll: true }); }; // the button he tapped went while it waited
</script>

{#snippet out()}<div class="lk-chips"><button class="lk-chip" onclick={v.back}>Back</button><a class="lk-chip" href="/help" data-sveltekit-reload>Help</a>{#if v.screenId === 'profile'}<button class="lk-chip" onclick={v.goSettings}>Settings</button>{/if}</div>{/snippet}
{#await screen}
  <div class="lk lk-scroll wait">{@render out()}<p class="lk-note" role="status">Getting this page…</p></div>
{:then M}
  <M.default {v} />
{:catch}
  <div class="lk lk-scroll wait">{@render out()}<p class="lk-note" role="alert">
    <!-- ⟦COPY-UNREVIEWED⟧; the first four ⟦CLINICIAN-UNSIGNED⟧ (docs/quality/signoff/clinician-crisis-path.md) -->
    {#if line === 'asked'}Your request for a person has not gone yet. Please use a number now: tap Help.
    {:else if line === 'no'}Your request for a person was not sent. Please use a number now: tap Help.
    {:else if line === 'question'}Before the on-call team can be told, you have to answer a question. Tap Help: the numbers and the question are there.
    {:else if line === 'gone'}Tap Help to see what happened to your request for a person. To get this page, try again.
    {:else if line === 'busy'}Something you sent was still on its way. To get this page, try again.
    {:else if line}MCSA has to open again to get this page, and what you have not sent {v.unsentIn || 'in your post'} would be lost. Send it or clear it, then try again.
    {:else}We could not get this page. Check your signal and try again.{/if}
  </p><button class="lk-btn" {@attach back} onclick={() => { screen = again(); }}>Try again</button></div>
{/await}

<style>
  .wait { padding: 48px 20px; }
</style>
