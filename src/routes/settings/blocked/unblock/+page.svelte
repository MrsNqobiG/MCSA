<!-- MS-14 Unblock confirm (layout and wording first drafted by Gemini, batch 08; recovered 21 Dec 2026, G28). The page IS the
     confirmation (Δ104), so there is no second dialog. It says "unblocked" only when the server did it. Gemini's and the
     612 list's "old conversations don't reopen" is not what dm.ts does today, so the page says what does happen. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { loadBlocks, unblock } from '$lib/blocks-client';

  type View = 'loading' | 'ready' | 'missing' | 'signed_out' | 'error' | 'done';
  let view = $state<View>('loading');
  let handle = $state('');
  let busy = $state(false);
  let failed = $state(false);

  async function load() {
    view = 'loading';
    const asked = (page.url.searchParams.get('handle') ?? '').toLowerCase();
    const r = await loadBlocks(fetch);
    if (r.state !== 'ok') { view = r.state; return; }
    handle = r.handles.find((h) => h.toLowerCase() === asked) ?? '';
    view = handle ? 'ready' : 'missing';
  }
  onMount(load);

  async function go() {
    if (busy) return;
    busy = true;
    failed = false;
    if (await unblock(fetch, handle)) view = 'done';
    else failed = true;
    busy = false;
  }
</script>

<svelte:head><title>Unblock · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="unblock" data-screen-code="MS-14" data-state={view}>
    <h1>{view === 'ready' ? `Unblock ${handle}?` : view === 'done' ? `${handle} is unblocked` : 'Unblock'}</h1>

    <div role="status" aria-live="polite">
      {#if view === 'loading'}<p>Checking your list…</p>
      {:else if view === 'signed_out'}<p>Sign in to change your blocked list. Help never needs an account.</p>
      {:else if view === 'error'}<p>Couldn't get your list just now. Nothing changed. Check your signal and try again.</p>
      {:else if view === 'missing'}<p>That man isn't on your blocked list.</p>
      {:else if view === 'done'}<p>You can see each other's posts again. He was not told.</p>
      {/if}
      {#if failed}<p>That didn't go through. {handle} is still blocked. Check your signal and try again.</p>{/if}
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
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; line-height: 1.5; }
  .panel .lk-btn { overflow-wrap: anywhere; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
</style>
