<!-- BM-41 · My patterns (on his phone) [D] (Screens List §3; Δ042). F16: he turns it on; plain counting over his own answers,
     each line with its reason; Reset forgets them. "Share with my pro" (F364) is a page of its own: it sends counts, never these lines.
     A regulatory adviser must look at it before real men use it. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { patternsFrom, type ToolUse } from '$lib/better-man-tools.js';
  import { forgetUses, loadGrowth, setPatterns } from '$lib/growth-store.js';

  let view = $state<'loading' | 'off' | 'on' | 'unavailable'>('loading');
  let uses = $state<ToolUse[]>([]);
  let unreadable = $state(0);
  let asking = $state(false), busy = $state(false), said = $state('');
  const lines = $derived(patternsFrom(uses));

  async function load() {
    try { const g = await loadGrowth(); uses = g.uses; unreadable = g.unreadable; view = g.patternsOn ? 'on' : 'off'; } catch { view = 'unavailable'; }
  }
  onMount(load);
  async function act(job: () => Promise<unknown>, ok: string) {
    if (busy) return;
    busy = true; said = '';
    try { await job(); asking = false; await load(); said = ok; } catch { await load(); said = "Your phone didn't finish that. This is what is still kept. Try again."; }
    busy = false; await tick(); document.getElementById('pat-said')?.focus();
  }
  async function ask(open: boolean) { asking = open; await tick(); document.getElementById(open ? 'reset-q' : 'reset')?.focus(); }
</script>

<svelte:head><title>My patterns · Tools</title></svelte:head>

<HelpLink />
<LookPage>
<main class="pat" data-screen-code="BM-41" data-state={view}>
  <h1>My patterns</h1>
  <p class="lede">What your own answers after a tool show. Simple counting, on this phone only. Nobody else sees it.</p>
  <p id="pat-said" class="said" role="status" tabindex="-1">{said}</p>
  {#if view === 'loading'}<p>Opening it on this phone…</p>
  {:else if view === 'unavailable'}<p><StillClearing stores={['mcsa-growth']}>This browser won't let the app keep anything on the phone (private browsing can do this), so there are no patterns here.</StillClearing></p>
  {:else if view === 'off'}
    <button type="button" class="lk-btn wide" disabled={busy} onclick={() => act(() => setPatterns(true), 'Patterns are on.')}>Show my patterns</button>
  {:else}
    {#if lines.length}
      <ul>{#each lines as l (l.text)}<li><b>{l.text}</b><span>{l.why}</span></li>{/each}</ul>
    {:else}<p>Not enough answers yet. After a tool, say whether it helped, and a line shows here in time.</p>{/if}
    <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => act(() => setPatterns(false), 'Patterns are off. Your answers are still on this phone.')}>Turn patterns off</button>
  {/if}
  {#if uses.length && (view === 'on' || view === 'off')}
    {#if asking}
      <p id="reset-q" tabindex="-1">Forget every tool answer on this phone? It can't be brought back.</p>
      <button type="button" class="lk-btn wide" disabled={busy} onclick={() => act(forgetUses, 'Forgotten.')}>Yes, forget them</button>
      <button type="button" class="lk-btn ghost wide" onclick={() => ask(false)}>Keep them</button>
    {:else}<button type="button" id="reset" class="lk-btn ghost wide" onclick={() => ask(true)}>Reset</button>{/if}
  {/if}
  {#if unreadable}<p>{unreadable} saved {unreadable === 1 ? 'thing' : 'things'} on this phone can't be opened. Logging out removes them.</p>{/if}
  {#if uses.length}<p><a class="back" href="/better-man/share-tools">Show a professional how often you use each tool</a></p>{/if}
  <p><a class="back" href="/better-man/tools">All tools</a></p>
</main>
</LookPage>

<style>
  .pat { display: flex; flex-direction: column; gap: var(--rel-md); }
  .pat p { margin: 0; }
  .said { font-weight: 700; }
  .said:empty { display: none; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 6px; font-size: calc(16px * var(--lk-a)); }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
