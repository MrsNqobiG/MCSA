<!-- BM-33 Journal request received, BM-34 Choose entries to send (F361). ⟦LAWYER-UNSIGNED⟧ (the words he says yes to) ⟦COPY-UNREVIEWED⟧
     His entries are read from this phone, on this phone. Only the words he sees under "This is what you send" leave it, when he presses Send. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { newestFirst, when } from '$lib/journal.js';
  import { listEntries } from '$lib/journal-store.js';
  let { data, form } = $props();

  type Entry = { id: number; at: number; prompt: string | null; text: string };
  let entries = $state<Entry[]>([]), phone = $state<'loading' | 'ready' | 'unavailable'>('loading');
  /** the ask he is answering; `picked`: his copy of each entry, which he may cut */
  let ask = $state<string | null>(null), picked = $state<Record<number, string>>({}), checking = $state(false), busy = $state(false), yes = $state(false);
  let head = $state<HTMLElement>();
  const to = $derived(data.asks.find((a) => a.id === ask)?.by ?? '');
  const going = $derived(entries.filter((e) => picked[e.id]?.trim()).map((e) => ({ at: new Date(e.at).toISOString(), prompt: e.prompt, text: picked[e.id].trim() })));
  const count = $derived(Object.keys(picked).length), long = $derived(going.some((e) => [...e.text].length > data.letters));
  onMount(async () => { try { entries = newestFirst((await listEntries()).entries); phone = 'ready'; } catch { phone = 'unavailable'; } });
  const toHead = async () => { await tick(); head?.focus(); };
  async function choose(id: string) { ask = id; picked = {}; checking = false; yes = false; await toHead(); }
  async function back() { if (checking) checking = false; else ask = null; await toHead(); }
  function tickOne(e: Entry) { if (e.id in picked) { const { [e.id]: _, ...rest } = picked; picked = rest; } else picked = { ...picked, [e.id]: e.text }; }
  const send = () => { busy = true; return async ({ result, update }: { result: { type: string }; update: (o?: { reset?: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; if (result.type === 'success') { ask = null; picked = {}; checking = false; yes = false; } await toHead(); }; };
</script>

<svelte:head><title>Send journal entries · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="js" data-screen-code={ask ? 'BM-34' : 'BM-33'}>
  <h1 tabindex="-1" bind:this={head}>{!ask ? 'Send journal entries' : checking ? `This is what you send to ${to}` : `Pick what ${to} may read`}</h1>
  {#if form && 'message' in form}<p class="said" role="alert">{form.message}</p>{:else if form && 'done' in form && !ask}<p class="said" role="status">{form.done}</p>{/if}

  {#if data.state === 'signed_out'}
    <p>A professional who works with you can ask to read journal entries. You pick what they get, or say no.</p>
    <a class="lk-btn wide" href="/signin?next=/journal/send" data-sveltekit-reload>Sign in</a>
  {:else if data.state === 'down'}<p role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if ask}
    {#if phone === 'loading'}<p>Opening your journal on this phone…</p>
    {:else if phone === 'unavailable'}<p role="alert">Your journal can't open on this phone, so there is nothing to pick.</p>
    {:else if !entries.length}<p>There is nothing in your journal on this phone.</p>
    {:else if checking}
      {#each going as e (e.at)}<section class="lk-card lk-pad"><p class="meta">{when(Date.parse(e.at))}{#if e.prompt} · {e.prompt}{/if}</p><p class="text">{e.text}</p></section>{/each}
      <form method="POST" action="?/send" use:enhance={send}>
        <input type="hidden" name="ask" value={ask} /><input type="hidden" name="entries" value={JSON.stringify(going)} />
        <p><strong>Nobody reads it straight away.</strong> If you need someone now, <a href="/help" data-sveltekit-reload>open Help</a>.</p>
        <p>{data.consent.wording}</p>
        <label class="pick"><input type="checkbox" name="yes" bind:checked={yes} /> <span>{data.consent.yes}</span></label>
        <button class="lk-btn wide" disabled={busy || !yes}>{busy ? 'Sending…' : `Send to ${to}`}</button>
      </form>
    {:else}
      <p>Tick an entry, then take out any words you don't want to send. Your journal itself doesn't change. At most {data.most}.</p>
      <ul>
        {#each entries as e (e.id)}
          <li>
            <label class="pick"><input type="checkbox" checked={e.id in picked} disabled={!(e.id in picked) && count >= data.most} onchange={() => tickOne(e)} /> <span>{when(e.at)}{#if e.prompt} · {e.prompt}{/if}</span></label>
            {#if e.id in picked}<textarea rows="5" aria-label="What you send from {when(e.at)}" bind:value={picked[e.id]}></textarea>{:else}<p class="text few">{e.text}</p>{/if}
          </li>
        {/each}
      </ul>
      {#if long}<p role="alert">One entry is too long. Take some out: at most {data.letters} letters.</p>{/if}
      <button type="button" class="lk-btn wide" disabled={!going.length || long} onclick={async () => { checking = true; await toHead(); }}>See what you send</button>
    {/if}
    <button type="button" class="lk-btn wide ghost" disabled={busy} onclick={back}>{checking ? 'Change it' : 'Cancel'}</button>
  {:else}
    {#each data.asks as a (a.id)}
      <section class="lk-card lk-pad" aria-labelledby="a-{a.id}">
        <h2 id="a-{a.id}">{a.by} asks to read some of your journal</h2>
        <p class="meta">A professional who works with you. {when(Date.parse(a.at))}</p>
        <p class="text">{a.why}</p>
        <p>You pick which entries, or parts. If something in them shows serious danger, they may need to act. Your sessions never depend on this.</p>
        <div class="row">
          <button type="button" class="lk-btn" disabled={phone === 'loading' || busy} onclick={() => choose(a.id)} aria-label="Choose entries for {a.by}">Choose entries</button>
          <form method="POST" action="?/no" use:enhance={send}><input type="hidden" name="ask" value={a.id} /><button class="lk-btn wide" disabled={busy} aria-label="No thanks, {a.by}">No thanks</button></form>
        </div>
      </section>
    {:else}<p>{data.stopped ? 'You have stopped this. Nobody can ask to read your journal.' : 'Nobody is asking now.'} Your journal stays on this phone.</p>{/each}

    {#if data.sent.length}
      <h2>What you sent</h2>
      {#each data.sent as s (s.id)}
        <details class="lk-card lk-pad"><summary>{s.to ?? 'A professional who has left'}, {when(Date.parse(s.at))}. {s.open ? 'They can open it.' : 'Closed to them.'}</summary>
          {#each s.entries as e, i (i)}<p class="meta">{when(Date.parse(e.at))}{#if e.prompt} · {e.prompt}{/if}</p><p class="text">{e.text}</p>{/each}</details>
      {/each}
      <p><a href="/privacy/access">Who opened it</a></p>
    {/if}
    {#if data.stopped}
      <form method="POST" action="?/again" use:enhance={send}><h2>Let them ask again?</h2><p>{data.consent.wording}</p><button class="lk-btn wide ghost" disabled={busy}>{data.consent.yes}</button></form>
    {:else}
      <form method="POST" action="?/stop" use:enhance={send}><h2>Stop this</h2><p>Nobody can ask any more, and what you sent is closed to them.</p><button class="lk-btn wide ghost" disabled={busy}>Stop sharing my journal</button></form>
    {/if}
  {/if}
  <p><a href="/journal">Back to my journal</a></p>
</main>
</LookPage>

<style>
  .js { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .js > :not(.lk-card) { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; overflow-wrap: anywhere; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-ink); overflow-wrap: anywhere; }
  p { margin: 0; line-height: 1.45; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .text { white-space: pre-line; overflow-wrap: anywhere; }
  .few { display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .said { font-weight: 700; }
  section, form, li, details { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row > * { flex: 1 1 120px; }
  ul { list-style: none; padding: 0; margin-top: 0; margin-bottom: 0; display: flex; flex-direction: column; gap: 16px; }
  .js > .lk-btn { width: calc(100% - 32px); box-sizing: border-box; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { width: 24px; height: 24px; flex: none; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; overflow-wrap: anywhere; }
</style>
