<!-- ST-16 Back up my journal and goals (heading and trade-off first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34).
     There is no backup service, so there is no switch: the page says what would be lost and points to the real export.
     F69: his Plans can be exported here too, to a plain text file made on this phone. Nothing is sent. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount, tick } from 'svelte';
  import { loadForExport } from '$lib/goals-store.js';
  import { plansText } from '$lib/plans-export';

  /** what this phone holds: read when the page opens, and read again when he asks for the file */
  let plans = $state<'loading' | 'none' | 'ready' | 'unavailable'>('loading');
  let count = $state(0), old = $state(0), lost = $state(0);
  /** the file's text, made BEFORE the question: his "Yes" then downloads at once, inside his tap (iOS drops a download that comes late) */
  let text = '';
  let confirming = $state(false), busy = $state(false);
  let said = $state('');

  async function say(words: string) { said = ''; await tick(); said = words; }
  async function focusId(id: string) { await tick(); document.getElementById(id)?.focus(); }

  async function look() {
    try {
      const r = await loadForExport();
      count = r.rows.length; old = r.oldWords.length; lost = r.unreadable;
      text = plansText(r.rows, Date.now(), r);
      plans = count || old ? 'ready' : 'none';
    } catch {
      text = '';
      plans = 'unavailable';
    }
  }
  onMount(look);

  async function again() { plans = 'loading'; await look(); await focusId('st16-plans'); }
  async function ask() {
    if (busy) return;
    busy = true;
    await say('Getting your Plans ready…');
    await look(); // what is here now: he may have deleted a Plan in another tab
    busy = false;
    if (plans !== 'ready') { await say(plans === 'none' ? 'There are no Plans on this phone now, so no file was made.' : ''); await focusId('st16-plans'); return; }
    await say('');
    confirming = true;
    await focusId('st16-q');
  }
  async function cancel() { confirming = false; await focusId('st16-export'); }

  async function download() {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      a.download = 'my-plans.txt';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30_000); // slow phones need time to read it
      confirming = false;
      await say(`Your Plans file should download now: my-plans.txt. ${count} ${count === 1 ? 'Plan' : 'Plans'}.${lost ? ` Not complete: ${lost} saved ${lost === 1 ? 'item' : 'items'} could not be opened.` : ''}`);
      await focusId('st16-export');
    } catch {
      await say("Couldn't make the file. Your Plans are still on this phone. Try again.");
    }
  }
</script>

<svelte:head><title>Back up my journal and goals · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="backup lk-open" data-screen-code="ST-16">
    <h1>Back up my journal and goals</h1>
    <p class="lede"><strong>There is no backup yet.</strong> Your journal and goals are only on this phone. Lose or reset the phone and they're gone.</p>

    <section class="panel" aria-labelledby="st16-gone">
      <h2 id="st16-gone">What removes them</h2>
      <ul>
        <li>Logging out, or deleting your account.</li>
        <li>Clearing this browser's data.</li>
        <li>Losing or resetting the phone.</li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="st16-copy">
      <h2 id="st16-copy">Keep a copy yourself</h2>
      <p>You can export your journal to a file. The file is plain text: anyone who opens it can read it, so keep it somewhere private.</p>
      <a class="lk-btn wide" href="/journal">Open my journal to export</a>
    </section>

    <section class="panel" aria-labelledby="st16-plans" data-plans={plans}>
      <h2 id="st16-plans" tabindex="-1">Your Plans</h2>
      {#if plans === 'loading'}
        <p role="status">Looking for your Plans on this phone…</p>
      {:else if plans === 'unavailable'}
        <p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so your Plans can't be read here.</StillClearing></p>
        <button type="button" class="lk-btn ghost wide" onclick={again}>Try again</button>
      {:else if plans === 'none'}
        <p>{lost ? `This phone could not open ${lost} saved ${lost === 1 ? 'item' : 'items'}, and found no Plans it can read, so there is nothing to export.` : 'There are no Plans on this phone, so there is nothing to export.'}</p>
        <a class="lk-btn ghost wide" href="/better-man/plans">Open my Plans</a>
      {:else}
        <p>You can export your {count === 1 ? 'Plan' : count ? `${count} Plans` : 'older look-backs'} to a file: each goal, its step, its reminder, the days you showed up and its journal. Who you asked to back a Plan is not in the file. The file is made on this phone. Nothing is sent.</p>
        {#if lost}<p role="alert" data-lost>This phone could not open {lost} saved {lost === 1 ? 'item' : 'items'}. {lost === 1 ? 'It' : 'They'} will not be in the file, and the file says so at the top.</p>{/if}
        {#if confirming}
          <p id="st16-q" tabindex="-1">The file is not locked. Anyone who can open your phone's files can read it, and deleting a Plan here won't delete the file.</p>
          <div class="row">
            <button type="button" class="lk-btn" onclick={download}>Yes, make the file</button>
            <button type="button" class="lk-btn ghost" onclick={cancel}>Not now</button>
          </div>
        {:else}
          <button type="button" class="lk-btn wide" id="st16-export" aria-disabled={busy} onclick={ask}>Export my Plans to a file</button>
        {/if}
      {/if}
      <p class="said" role="status" aria-live="polite">{said}</p>
    </section>

    <p>A goal you shared with your grootman is also kept by MCSA, so he can see it.</p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .backup { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  .said { min-height: 0; }
  [tabindex='-1']:focus-visible { outline: 2px solid var(--t-text); outline-offset: 3px; }
</style>
