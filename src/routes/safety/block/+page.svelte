<!-- N10 Block confirm (Batch 08, reviewed 19 Dec 2026). The block is the REAL one: POST /api/dm { block, on: true }
     (src/lib/server/dm.ts setBlock — the same block A15 and A20 use), with a 12-second timeout. The screen says
     "blocked" only when the server answers ok; signed out, unknown handle, rate limit, error or timeout each say
     plainly that nothing changed. Copy states only what the server does today: no more DMs either way, and the
     two-way post filter (src/lib/server/post-access.ts). Gemini's version kept the block in browser storage only and
     claimed rallies, Net invites and search — removed. Undo lives on his profile (A15), where Unblock is real. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { blockOutcome, cleanBlockHandle } from '$lib/safety-tools.js';

  const handle = $derived(cleanBlockHandle(page.url.searchParams.get('handle')));

  let mounted = $state(false); // the Block button does nothing before the page's code runs (early-tap guard)
  let open = $state(false);
  let busy = $state(false);
  let result = $state<ReturnType<typeof blockOutcome> | null>(null);

  onMount(() => { mounted = true; });

  async function executeBlock() {
    if (!handle || busy) return;
    busy = true;
    result = null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let status: number | null = null;
    let body: unknown = null;
    try {
      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ block: handle, on: true }),
        signal: ctrl.signal
      });
      status = res.status;
      body = await res.json().catch(() => null);
    } catch {
      status = null; // offline or timed out: nothing changed
    } finally {
      clearTimeout(timer);
      busy = false;
    }
    result = blockOutcome(status, body);
  }

  const confirmProps = $derived({
    title: `Block @${handle ?? ''}?`,
    description: 'Neither of you can message the other, and neither sees the other’s posts. Nobody is told.',
    confirm: 'Block',
    cancel: 'Keep things as they are',
    onconfirm: executeBlock
  });
</script>

<svelte:head><title>Block · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="block-page" data-screen-code="N10" data-block-state={result?.state ?? 'ask'}>
    {#if !handle}
      <h1>Block someone</h1>
      <p class="lede">Open Block from a brother's profile or a conversation, so we know who you mean.</p>
      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    {:else if result?.state === 'blocked'}
      <h1>@{handle} is blocked</h1>
      <section class="panel highlight" role="status" aria-live="polite">
        <p class="body">{result.line} Neither of you can message the other, and neither of you sees the other's posts.</p>
        <p class="meta">To undo it, open his profile and tap Unblock.</p>
        <a class="lk-btn wide" href="/?screen=dms">Back to Inbox</a>
      </section>
    {:else}
      <h1>Block @{handle}?</h1>
      <p class="lede">Nobody is told. You can undo it from his profile.</p>

      <section class="panel highlight">
        <ul class="facts">
          <li>Neither of you can message the other.</li>
          <li>You don't see his posts, and he doesn't see yours.</li>
          <li>Nobody is told you blocked him.</li>
        </ul>

        {#if result}
          <p class="err" role="alert">{result.line}</p>
          {#if result.state === 'signed_out'}
            <a class="lk-btn ghost wide" href="/signin">Sign in</a>
          {/if}
        {/if}

        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="n10.block" disabled={!mounted || busy} onclick={() => (open = true)}>
            {busy ? 'Blocking…' : `Block @${handle}`}
          </button>
          <a class="lk-btn ghost wide" href="/?screen=dms">Cancel</a>
        </div>
      </section>
    {/if}
  </main>
</LookPage>

<ConfirmDialog bind:open {...confirmProps}/>

<style>
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .facts { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
  .body { margin: 0; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .lk-btn:disabled { opacity: 0.6; }
</style>
