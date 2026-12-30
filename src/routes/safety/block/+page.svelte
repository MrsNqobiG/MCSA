<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N10 Block confirm (Batch 08, reviewed 19 Dec 2026). F30: the real block (POST /api/dm, src/lib/server/dm.ts setBlock)
     through message-store.ts: kept on this phone first, so with no signal it waits and goes by itself. "Blocked" is said only
     when the server said so. Words state only what the server does today: no messages and no posts, both ways. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { actSafe, whoHere } from '$lib/message-store';
  import { blockOutcome, cleanBlockHandle } from '$lib/safety-tools.js';

  const handle = $derived(cleanBlockHandle(page.url.searchParams.get('handle')));

  let mounted = $state(false); // the Block button does nothing before the page's code runs (early-tap guard)
  let open = $state(false);
  let busy = $state(false);
  let result = $state<ReturnType<typeof blockOutcome> | null>(null);
  let crews = $state<{ id: string; name: string }[]>([]); // MS-13: the crews they share

  onMount(() => { mounted = true; if (handle) void whoHere(fetch).catch(() => ''); }); // while there is signal: should it go, his block can still wait under his own name

  async function executeBlock() {
    if (!handle || busy) return;
    busy = true;
    result = null;
    // F299: asked at every press. The answer from when the page opened may be from before he was here, and would refuse him each time
    const r = await actSafe(fetch, { kind: 'block', who: await whoHere(fetch).catch(() => ''), at: Date.now(), handle, on: true }).catch(() => ({ state: 'refused' as const, reason: '', body: {} as Record<string, unknown> }));
    busy = false;
    result = blockOutcome(r.state, r.reason);
    const c = r.body.crews;
    crews = result.state === 'blocked' && Array.isArray(c) ? c.filter((x) => /^k-[0-9a-f]{10}$/.test(x?.id)) : [];
    await tick(); document.getElementById('block-h')?.focus();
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
  <main class="block-page lk-open" data-screen-code={crews.length ? 'MS-13' : 'N10'} data-block-state={result?.state ?? 'ask'}>
    {#if !handle}
      <h1>Block someone</h1>
      <p class="lede">Open Block from a brother's profile or a conversation, so we know who you mean.</p>
      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    {:else if result?.state === 'blocked'}
      <h1 id="block-h" tabindex="-1">@{handle} is blocked</h1>
      <section class="panel" role="status" aria-live="polite">
        <p class="body">{result.line} Neither of you can message the other, and neither of you sees the other's posts.</p>
        <p class="meta">To undo it, open your <a href="/settings/blocked">blocked list</a>.</p>
        {#if crews.length}
          <h2>He's in your crew</h2>
          <p class="body">You won't see his messages there, and he won't see yours. The crew carries on, and nobody in it is told.</p>
          {#each crews as w (w.id)}
            <a class="lk-btn wide" href="/crews/{w.id}">Stay in {w.name}</a>
            <a class="lk-btn ghost wide" href="/crews/{w.id}/leave">Leave or move from {w.name}</a>
          {/each}
        {:else}<a class="lk-btn wide" href="/messages">Back to Inbox</a>{/if}
      </section>
    {:else if result?.state === 'waits'}
      <h1 id="block-h" tabindex="-1">The block on @{handle} is waiting</h1>
      <section class="panel" role="status" aria-live="polite">
        <p class="body">{result.line} You don't have to do it again.</p>
        <p class="body">Your inbox on this phone hides him now. Until the block goes, he can still see your posts and write to you.</p>
        <p class="meta">To take it back, open your <a href="/settings/blocked">blocked list</a>.</p>
        <a class="lk-btn wide" href="/messages">Back to Inbox</a>
      </section>
    {:else}
      <h1>Block @{handle}?</h1>
      <p class="lede">Nobody is told. You can undo it in your blocked list.</p>

      <section class="panel">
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
          <a class="lk-btn ghost wide" href="/messages">Cancel</a>
        </div>
      </section>
    {/if}
  </main>
</LookPage>

<ConfirmDialog bind:open {...confirmProps}/>

<style>
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .lk-btn { overflow-wrap: anywhere; min-width: 0; }
  .facts { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
  .body { margin: 0; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .meta a { color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
