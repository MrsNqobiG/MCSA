<!-- MS-05 Conversation info (layout first drafted by Gemini, batch 08; recovered 22 Dec 2026, G34). Who the thread is with,
     from GET /api/dm/[id]/info, which marks nothing read. Block and Report are the real ones. Mute, read receipts and
     deleting a conversation have no backend, so the page says so instead of offering them. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { loadThreadInfo, type ThreadInfo } from '$lib/recovered-client';

  let info = $state<ThreadInfo | null>(null);
  let open = $state(false);
  const MET: Record<string, string> = { expert: 'You reached out to this expert.', reached_out: 'He reached out to you.', fireside: 'Met in a Fireside' };

  async function load() {
    info = null;
    info = await loadThreadInfo(fetch, page.params.id ?? '');
  }
  onMount(load);
</script>

<svelte:head><title>Conversation info · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="conv" data-screen-code="MS-05" data-state={info?.state ?? 'loading'}>
    {#if info?.state === 'ok'}
      <h1>{info.handle}</h1>
      <p class="lede">{MET[info.met] ?? MET.fireside}</p>
      <nav class="panel" aria-label="This conversation">
        {#if info.blockedByMe}
          <a class="row" href="/settings/blocked/unblock?handle={encodeURIComponent(info.handle)}"><Icon name="shield" size={18} /><span>You blocked {info.handle}. Unblock</span></a>
        {:else}
          <a class="row" href="/safety/block?handle={encodeURIComponent(info.handle)}"><Icon name="shield" size={18} /><span>Block {info.handle}</span></a>
        {/if}
        <button type="button" class="row" data-action="ms05.report" onclick={() => (open = true)}><Icon name="flag" size={18} /><span>Report a rule break</span></button>
        <a class="row" href="/worried"><Icon name="heart-handshake" size={18} /><span>I'm worried about him</span></a>
        <a class="row" href="/messages/mute" data-mute-link><Icon name="bell-off" size={18} /><span>Mute</span></a>
        <a class="row" href="/messages/read-receipts" data-receipts-link><Icon name="check" size={18} /><span>Read receipts</span></a>
        <a class="row" href="/settings/blocked"><Icon name="list" size={18} /><span>Blocked list</span></a>
      </nav>
      <p class="small">Not built yet: muting, read receipts, and deleting a conversation.</p>
    {:else}
      <h1>Conversation info</h1>
      <div role="status" aria-live="polite">
        {#if info === null}<p>Getting the details…</p>
        {:else if info.state === 'signed_out'}<p>Sign in to see your conversations. Help never needs an account.</p>
        {:else if info.state === 'not_found'}<p>We can't find that conversation.</p>
        {:else}<p>Couldn't get the details just now. Check your signal and try again.</p>{/if}
      </div>
      {#if info?.state === 'error'}<button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>{/if}
      {#if info?.state === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}
    {/if}
    <p><a class="back" href="/?screen=dms">Back to messages</a></p>
  </main>
</LookPage>

{#if info?.state === 'ok'}<ReportSheet bind:open kind="dm" ref={info.handle} targetHandle={info.handle} />{/if}

<style>
  .conv { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { overflow-wrap: anywhere; }
  .panel { display: flex; flex-direction: column; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .panel .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 10px 16px; border: 0; border-top: 1px solid var(--t-line); background: none; color: var(--t-text); font: inherit; font-weight: 700; text-align: left; text-decoration: none; cursor: pointer; }
  .panel .row:first-child { border-top: 0; }
  .row span { min-width: 0; overflow-wrap: anywhere; }
  .small { color: var(--t-muted); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
