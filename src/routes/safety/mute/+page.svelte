<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MS-12 Mute. F19 (22 Dec 2026): real, POST /api/mutes. He is never told, and nothing changes for him. The page lists what a
     mute does on the server today: no notices he causes, and his words out of the lists. The crew's own talk is not touched. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { change, loadMen, type Men } from '$lib/blocks-client';
  import { notYet } from '$lib/safety-tools.js';
  import { notSaved } from '$lib/mutes-client';
  import { cleanBlockHandle } from '$lib/safety-tools.js';

  const handle = $derived(cleanBlockHandle(page.url.searchParams.get('handle')));
  let got = $state<Men | null>(null);
  let busy = $state(false), said = $state('');
  const him = $derived(got?.state === 'ok' && handle ? got.men.find((m) => m.handle.toLowerCase() === handle.toLowerCase()) : undefined);
  const muted = $derived(!!him && him.waits !== 'off');

  async function load() { got = null; got = await loadMen(fetch, 'mute'); }
  onMount(() => { void load(); });
  async function set(on: boolean) {
    if (busy || got?.state !== 'ok' || !handle) return;
    busy = true; said = '';
    const r = await change(fetch, 'mute', got.who, handle, on).catch(() => ({ state: 'refused', reason: '' }));
    const others = got.men.filter((m) => m !== him), waits = r.state === 'waits';
    if (r.state === 'done' || waits) got = { ...got, men: on ? [...others, { handle, waits: waits ? 'on' : null }] : waits ? [...others, { handle, waits: 'off' }] : others };
    busy = false;
    await tick();
    said = waits ? `${notYet(r.reason)} ${handle} will be ${on ? 'muted' : 'unmuted'} then.`
      : r.state === 'done' ? (on ? `${handle} is muted. He is not told.` : `${handle} is not muted any more.`) : notSaved(r.reason);
    await tick(); document.getElementById('mute-said')?.focus();
  }
</script>

<svelte:head><title>Mute · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="mute lk-open" data-screen-code="MS-12" data-state={handle ? (got?.state ?? 'loading') : 'nobody'}>
  <p role="status" class="said" id="mute-said" tabindex="-1">{said}</p>
  {#if !handle}
    <h1>Mute someone</h1>
    <p>Open Mute from a man's profile or a conversation, so we know who you mean.</p>
  {:else if got?.state === 'ok'}
    <h1>{him?.waits === 'on' ? `Muting ${handle} is waiting` : muted ? `${handle} is muted` : `Mute ${handle}?`}</h1>
    <ul>
      <li>You get no notices about what he does: messages, replies, reactions, shoutouts, or asking to talk or to back a Plan. If you asked him something, you still hear his answer.</li>
      <li>His posts and replies stay out of your feed, the Firesides, the walls and rallies.</li>
      <li>He can still write to you, and you still see him in your crew. Older notices stay in your list.</li>
      <li>He is not told.</li>
    </ul>
    <button type="button" class="lk-btn wide" class:ghost={muted} disabled={busy} onclick={() => set(!muted)}>{busy ? 'Saving…' : muted ? `Unmute ${handle}` : `Mute ${handle}`}</button>
    <p>If you want him gone both ways, <a href="/safety/block?handle={encodeURIComponent(handle)}">block him</a>.</p>
  {:else}<h1>Mute {handle}?</h1><PageState state={got?.state ?? 'loading'} what="your list" retry={load} />{/if}
  <p><a class="back" href="/settings/messages">Messages and privacy</a></p>
</main>
</LookPage>

<style>
  .mute { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { overflow-wrap: anywhere; }
  ul { margin: 0; padding: 16px 0 16px 20px; display: flex; flex-direction: column; gap: 8px; border-block: 1px solid var(--lk-hair); }
  p { margin: 0; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  .mute .lk-btn { overflow-wrap: anywhere; }
  p > a { display: inline-flex; align-items: center; min-height: 48px; text-decoration: underline; }
</style>
