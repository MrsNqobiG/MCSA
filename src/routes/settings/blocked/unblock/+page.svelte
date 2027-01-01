<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MS-14 Unblock confirm (layout and wording first drafted by Gemini, batch 08; recovered 21 Dec 2026, G28). The page IS the
     confirmation (Δ104), so there is no second dialog. It says "unblocked" only when the server did it. Old conversations
     come back for both men (operator, 22 Dec 2026), which replaces the 612 list's "don't reopen". -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { notYet } from '$lib/safety-tools.js';
  import { change, loadMen } from '$lib/blocks-client';

  type View = 'loading' | 'ready' | 'missing' | 'signed_out' | 'error' | 'waits' | 'done';
  let view = $state<View>('loading');
  let handle = $state('');
  let busy = $state(false);
  let failed = $state('');
  let who = '', waits = $state(''), never = false; // never: his block has not reached MCSA yet

  async function load() {
    view = 'loading';
    const asked = (page.url.searchParams.get('handle') ?? '').toLowerCase();
    const r = await loadMen(fetch, 'block');
    if (r.state !== 'ok') { view = r.state; return; }
    who = r.who;
    const man = r.men.find((m) => m.handle.toLowerCase() === asked);
    handle = man?.handle ?? ''; never = man?.waits === 'on';
    view = handle ? 'ready' : r.old ? 'error' : 'missing'; // an old list can't say he isn't on it
  }
  onMount(load);

  async function go() {
    if (busy) return;
    busy = true;
    failed = '';
    const r = await change(fetch, 'block', who, handle, false).catch(() => ({ state: 'refused', reason: '' }));
    busy = false;
    if (r.state === 'done') view = 'done';
    else if (r.state === 'waits') { waits = never ? 'Your block had not gone yet, so it will not go now. MCSA is told as soon as there is an answer.' : notYet(r.reason) + ' Until then he stays blocked.'; view = 'waits'; }
    else { failed = r.reason === 'signed_out' ? `You are signed out. ${handle} is still blocked.` : r.reason === 'other_man' ? 'Someone else is signed in on this phone. Nothing changed.' : r.state === 'unkept' ? "MCSA didn't answer, so we can't say if he is unblocked. Check your signal and try again." : `That didn't go through. ${handle} is still blocked. Try again in a moment.`; return; }
    await tick(); document.getElementById('unblock-h')?.focus();
  }
</script>

<svelte:head><title>Unblock · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="unblock lk-open" data-screen-code="MS-14" data-state={view}>
    <h1 id="unblock-h" tabindex="-1">{view === 'ready' ? `Unblock ${handle}?` : view === 'done' ? `${handle} is unblocked` : view === 'waits' ? `Unblocking ${handle} is waiting` : 'Unblock'}</h1>

    <div role="status" aria-live="polite">
      {#if view === 'loading'}<p class="lk-wait">Checking your list…<Slow /></p>
      {:else if view === 'signed_out'}<p>Sign in to change your blocked list. Help never needs an account.</p>
      {:else if view === 'error'}<p>Couldn't get your list just now. Nothing changed. Check your signal and try again.</p>
      {:else if view === 'missing'}<p>That man isn't on your blocked list.</p>
      {:else if view === 'waits'}<p>{waits}</p>
      {:else if view === 'done'}<p>You can see each other's posts again. He was not told.</p>
      {/if}
      {#if failed}<p>{failed}</p>{/if}
    </div>

    {#if view === 'ready'}
      <section class="panel">
        <p>You'll see each other's posts again. If you had a conversation, it comes back for both of you.</p>
        <p class="meta">He is not told when you block or unblock him.</p>
        <button type="button" class="lk-btn wide" data-action="ms14.unblock" disabled={busy} onclick={go}>{busy ? 'Unblocking…' : `Unblock ${handle}`}</button>
        <a class="lk-btn ghost wide" href="/settings/blocked">Keep him blocked</a>
      </section>
    {:else}
      {#if view === 'error'}<button type="button" class="lk-btn wide" onclick={load}>Try again</button>{/if}
      {#if view === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}
      <a class="lk-btn ghost wide" href="/settings/blocked">Back to Blocked list</a>
    {/if}
  </main>
</LookPage>

<style>
  .unblock { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { overflow-wrap: anywhere; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; line-height: 1.5; }
  .panel .lk-btn { overflow-wrap: anywhere; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
</style>
