<!-- BM-41 "Share with my pro" (F364), the man's side of PR-52. ⟦LAWYER-UNSIGNED⟧ (the words he says yes to) ⟦COPY-UNREVIEWED⟧
     Counted on this phone. Only the numbers he sees here leave it, when he presses Send. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ToolCount from '$lib/ToolCount.svelte';
  import { loadGrowth } from '$lib/growth-store.js';
  import { countTools, type ToolCount as Count } from '$lib/tool-count.js';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  let count = $state<Count | null>(null), phone = $state<'loading' | 'ready' | 'unavailable'>('loading'), yes = $state(false), busy = $state(false), to = $state(''), said = $state<HTMLElement>();
  const open = $derived(data.sent.filter((s) => s.open).length);
  onMount(async () => { try { count = countTools((await loadGrowth()).uses, data.weeks); phone = 'ready'; } catch { phone = 'unavailable'; } });
  const go = () => { busy = true; return async ({ result, update }: { result: { type: string }; update: (o?: { reset?: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; if (result.type === 'success') yes = false; await tick(); said?.focus(); }; };
</script>

<svelte:head><title>Show a professional your tools · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="ts" data-screen-code="BM-41">
  <h1>Show a professional your tools</h1>
  <p class="said" role={form && 'message' in form ? 'alert' : 'status'} tabindex="-1" bind:this={said}>{form && 'message' in form ? form.message : form && 'done' in form ? form.done : ''}</p>
  {#if data.state === 'signed_out'}
    <p>You can send a professional who works with you how often you finish each tool.</p>
    <a class="lk-btn wide" href="/signin?next=/better-man/share-tools" data-sveltekit-reload>Sign in</a>
  {:else if data.state === 'down'}<p role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if !data.pros.length}<p>Nobody works with you now. Once a professional has confirmed a session with you, you can send them this.</p><a class="lk-btn wide" href="/better-man/pros">Find a professional</a>
    {:else if phone === 'loading'}<p>Counting on this phone…</p>
    {:else if phone === 'unavailable'}<p role="alert">Your tools can't be read on this phone, so there is nothing to send.</p>
    {:else if !count?.tools.length}<p>You have not finished a tool on this phone in the last {data.weeks} weeks, so there is nothing to send.</p>
    {:else}
      <section class="lk-card lk-pad" aria-labelledby="what-h"><h2 id="what-h">This is what you send</h2><ToolCount {count} chartFrom={data.chartFrom} id="new" /></section>
      <form method="POST" action="?/send" use:enhance={go}>
        <input type="hidden" name="count" value={JSON.stringify(count)} />
        <label for="to">Send it to</label>
        <select id="to" name="to" required bind:value={to}><option value="">Pick someone who works with you</option>{#each data.pros as p (p.id)}<option value={p.id}>{p.by}</option>{/each}</select>
        <p>{data.consent.wording}</p>
        <label class="pick"><input type="checkbox" name="yes" bind:checked={yes} /> <span>{data.consent.yes}</span></label>
        <button class="lk-btn wide" disabled={busy || !yes || !to}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    {/if}
    {#if data.sent.length}
      <h2>What you sent</h2>
      {#each data.sent as s, i (s.at)}
        <details class="lk-card lk-pad"><summary>{s.to ?? 'A professional who has left'}, {FMT_DATE_TIME.format(new Date(s.at))}. {s.open ? 'They can open it.' : 'Closed to them.'}</summary><ToolCount count={s.count} chartFrom={data.chartFrom} id="sent-{i}" /></details>
      {/each}
      <p><a href="/privacy/access">Who opened it</a></p>
      {#if open}<form method="POST" action="?/stop" use:enhance={go}><h2>Stop this</h2><p>What you sent is closed to everyone you sent it to.</p><button class="lk-btn wide ghost" disabled={busy}>Stop sharing my tools</button></form>{/if}
    {/if}
  {/if}
  <p><a href="/better-man/tools/patterns">Back to my patterns</a></p>
</main>
</LookPage>

<style>
  .ts { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .ts > :not(.lk-card) { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; overflow-wrap: anywhere; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  p { margin: 0; line-height: 1.45; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .said { font-weight: 700; }
  .said:empty { display: none; }
  section, form, details { display: flex; flex-direction: column; gap: 10px; }
  .ts > .lk-btn { width: calc(100% - 32px); box-sizing: border-box; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .pick input { width: 24px; height: 24px; flex: none; }
  select { width: 100%; min-height: 48px; box-sizing: border-box; font: inherit; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; overflow-wrap: anywhere; }
</style>
