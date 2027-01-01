<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N37 Blocked list (layout and wording first drafted by Gemini, batch 08; recovered 21 Dec 2026, G28). His real list from
     GET /api/dm/blocks. The page says only what a block does in the server today: posts and messages, both ways. -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { loadMen, type Men } from '$lib/blocks-client';

  let result = $state<Men | null>(null);
  async function load() {
    result = null;
    result = await loadMen(fetch, 'block');
  }
  onMount(() => { void load(); const again = () => { if (result?.state !== 'ok' || result.old) void load(); }; addEventListener('online', again); return () => removeEventListener('online', again); });
</script>

<svelte:head><title>Blocked list · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="blocked-list lk-open" data-screen-code="N37" data-state={result?.state ?? 'loading'}>
    <h1>Blocked list</h1>
    <p class="lede">A man you block can't see your posts or message you, and you don't see his. He is not told.</p>

    <div role="status" aria-live="polite">
      {#if result === null}
        <p class="lk-wait">Getting your list…<Slow /></p>
      {:else if result.state === 'signed_out'}
        <p>Sign in to see your blocked list. Help never needs an account.</p>
      {:else if result.state === 'error'}
        <p>Couldn't get your list just now. Your blocks still work. Check your signal and try again.</p>
      {:else if result.old}
        <p>{result.old > 1 ? "MCSA didn't answer. This is your list as this phone last saw it." : "Couldn't get your list just now. Your blocks still work. Check your signal and try again."}</p>
      {:else if result.men.length === 0}
        <EmptyState icon="eye-off" text="Nobody blocked." />
      {/if}
    </div>
    {#if result?.state === 'error' || (result?.state === 'ok' && result.old)}<button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>{/if}
    {#if result?.state === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}

    {#if result?.state === 'ok' && result.men.length > 0}
      <ul class="list" aria-label="Men you blocked">
        {#each result.men as { handle: h, waits } (h)}
          <li class="panel">
            <span class="who">{h}{#if waits}<span class="wait">{waits === 'on' ? 'Block waiting to go' : 'Unblock waiting to go'}</span>{/if}</span>
            {#if waits === 'off'}<a class="lk-btn ghost" href="/safety/block?handle={encodeURIComponent(h)}" aria-label="Keep blocked: {h}">Keep blocked</a>
            {:else}<a class="lk-btn ghost" href="/settings/blocked/unblock?handle={encodeURIComponent(h)}" aria-label="Unblock {h}">Unblock</a>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    <p><a class="back" href="/?screen=privacy">Back to Privacy centre</a></p>
  </main>
</LookPage>

<style>
  .blocked-list { display: flex; flex-direction: column; gap: var(--rel-md); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .wait { display: block; font-weight: 400; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .who { font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); overflow-wrap: anywhere; min-width: 0; }
  .panel .lk-btn { min-height: 48px; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
