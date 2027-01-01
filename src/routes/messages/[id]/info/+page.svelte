<!-- MS-05 Conversation info (layout first drafted by Gemini, batch 08; recovered 22 Dec 2026, G34). Who the thread is with,
     from GET /api/dm/[id]/info, which marks nothing read. Block and Report are the real ones. MS-25: removing
     it from his own inbox is F18. Mute is F19.
     G110 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { goto } from '$app/navigation';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { leave, onPhone } from '$lib/message-store';
  import { MET, why } from '$lib/talk-client';
  import { loadThreadInfo, type ThreadInfo } from '$lib/recovered-client';

  let info = $state<ThreadInfo | null>(null);
  let open = $state(false);
  let him = $state(''); // F30: no answer: who this phone says the conversation is with, so he can still block, mute and report

  async function load() {
    info = null;
    const id = page.params.id ?? '';
    info = await loadThreadInfo(fetch, id);
    const kept = info.state === 'error' ? await onPhone().catch(() => null) : null;
    him = kept?.threads.find((t) => t.id === id)?.handle ?? kept?.waiting.flatMap((w) => (w.kind !== 'receipts' && w.thread === id ? [w.handle] : []))[0] ?? '';
  }
  let asking = $state(false), busy = $state(false), said = $state('');
  async function remove() {
    if (busy) return;
    busy = true; said = '';
    const id = page.params.id ?? '', r = await leave(fetch, id); // F20: a message still waiting here must not bring it back
    busy = false;
    if (r.ok) await goto('/messages?removed=1'); else said = r.reason === 'offline' ? why('offline') : `Not removed. ${why(r.reason)}`;
  }
  onMount(load);
</script>

<svelte:head><title>Conversation info · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="conv lk-open" data-screen-code="MS-05" data-state={info?.state ?? 'loading'}>
    {#if info?.state === 'ok'}
      <h1>{info.handle}</h1>
      {#if info.met}<p class="lede">{MET[info.met]}</p>{/if}
      <nav class="panel" aria-label="This conversation">
        <a class="row" href="/?screen=member&man={encodeURIComponent(info.handle)}" data-sveltekit-reload><Icon name="user" size={18} /><span>See his profile</span></a>
        {#if info.blockedByMe}
          <a class="row" href="/settings/blocked/unblock?handle={encodeURIComponent(info.handle)}"><Icon name="shield" size={18} /><span>You blocked {info.handle}. Unblock</span></a>
        {:else}
          <a class="row" href="/safety/block?handle={encodeURIComponent(info.handle)}"><Icon name="shield" size={18} /><span>Block {info.handle}</span></a>
        {/if}
        <a class="row" href="/safety/mute?handle={encodeURIComponent(info.handle)}"><Icon name="bell-off" size={18} /><span>Mute or unmute</span></a>
        <button type="button" class="row" data-action="ms05.report" onclick={() => (open = true)}><Icon name="flag" size={18} /><span>Report a rule break</span></button>
        <a class="row" href="/messages/receipts"><Icon name="eye" size={18} /><span>Read receipts</span></a>
        <a class="row" href="/worried"><Icon name="heart-handshake" size={18} /><span>I'm worried about him</span></a>
        <a class="row" href="/settings/blocked"><Icon name="list" size={18} /><span>Blocked list</span></a>
        <button type="button" class="row" disabled={busy} onclick={() => (asking = true)}><Icon name="trash-2" size={18} /><span>{busy ? 'Removing…' : 'Remove from my inbox'}</span></button>
      </nav>
      <p role="status" class="said">{said}</p>
    {:else}
      <h1>Conversation info</h1>
      <div role="status" aria-live="polite">
        {#if info === null}<p class="lk-wait">Getting the details…<Slow /></p>
        {:else if info.state === 'signed_out'}<p>Sign in to see your conversations. Help never needs an account.</p>
        {:else if info.state === 'not_found'}<p>We can't find that conversation.</p>
        {:else}<p>Couldn't get the details just now. Check your signal and try again.</p>{/if}
      </div>
      {#if him}
        <nav class="panel" aria-label="What you can do with no signal">
          <a class="row" href="/safety/block?handle={encodeURIComponent(him)}"><Icon name="shield" size={18} /><span>Block {him}</span></a>
          <a class="row" href="/safety/mute?handle={encodeURIComponent(him)}"><Icon name="bell-off" size={18} /><span>Mute or unmute</span></a>
          <button type="button" class="row" data-action="ms05.report" onclick={() => (open = true)}><Icon name="flag" size={18} /><span>Report a rule break</span></button>
        </nav>
      {/if}
      {#if info?.state === 'error'}<button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>{/if}
      {#if info?.state === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}
    {/if}
    <p><a class="back" href={info?.state === 'ok' ? `/messages/${page.params.id}` : '/messages'}>{info?.state === 'ok' ? 'Back to the conversation' : 'Inbox'}</a></p>
  </main>
</LookPage>

{#if info?.state === 'ok'}<ReportSheet bind:open kind="dm" ref={info.handle} targetHandle={info.handle} />{:else if him}<ReportSheet bind:open kind="dm" ref={him} targetHandle={him} />{/if}
{#if info?.state === 'ok'}<ConfirmDialog bind:open={asking} title="Remove this conversation from your inbox?" description="Everything in it so far goes from your inbox for good. {info.handle} keeps his copy, and is not told. If he writes again, you see only the new messages." confirm="Remove conversation" cancel="Keep it" onconfirm={remove} />{/if}

<style>
  .said { margin: 0; font-weight: 700; }
  .conv { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { overflow-wrap: anywhere; font-size: calc(50px * var(--lk-a)); }
  .panel { display: flex; flex-direction: column; border-bottom: 1px solid var(--lk-hair); }
  .panel .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 10px 0; border: 0; border-top: 1px solid var(--lk-hair); background: none; color: var(--t-text); font: inherit; font-weight: 700; text-align: left; text-decoration: none; cursor: pointer; }
  .row span { min-width: 0; overflow-wrap: anywhere; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
