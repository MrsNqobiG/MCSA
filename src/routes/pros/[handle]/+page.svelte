<!-- N110 Refer a brother to this professional (F386). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ whether this is touting for a professional.
     His own tap only. The brother reads the card and who sent it; nothing says that the sender knows or booked this professional. The card
     goes in a private message (kept on the phone when there is no signal), or outside MCSA through the phone's own share sheet. -->
<script lang="ts">
  import { tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { loadInbox, why } from '$lib/talk-client';
  import { act, mark, onlyFor } from '$lib/message-store';
  import { newClientRef } from '$lib/client-ref.js';
  import { page } from '$app/state';

  let { data } = $props();
  const WORDS = "Here is a professional on Men's Conference SA. Their card is below.";
  let view = $state<'shut' | 'loading' | 'ok' | 'signed_out' | 'error'>('shut'), me = $state(''), men = $state<{ id: string; name: string }[]>([]), to = $state(''), busy = $state(false), said = $state('');
  let done = $state<{ href: string; line: string } | null>(null);
  // one reference a man while the page is open: pressing again after a lost answer never sends it twice
  const refs = new Map<string, string>();
  const refOf = (id: string) => { if (!refs.has(id)) refs.set(id, newClientRef() ?? ''); return refs.get(id)!; };
  async function say(line: string) { said = ''; await tick(); said = line; }

  async function open() {
    view = 'loading'; done = null; said = '';
    const at = mark(), inbox = await loadInbox(fetch);
    if (inbox.state !== 'ok') { view = inbox.state === 'signed_out' ? 'signed_out' : 'error'; return; }
    me = inbox.me; await onlyFor(me, at).catch(() => {});
    men = inbox.threads.filter((t) => !t.expert).map((t) => ({ id: t.id, name: t.handle })); to = men.length === 1 ? men[0].id : '';
    view = 'ok'; await tick(); document.getElementById('send-h')?.focus();
  }
  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (busy || !data.pro) return;
    const man = men.find((m) => m.id === to);
    if (!man) return say('Pick who it goes to.');
    busy = true; said = '';
    const r = await act(fetch, { kind: 'send', who: me, thread: man.id, handle: man.name, at: Date.now(), ref: refOf(man.id), body: WORDS, card: `pro:${data.pro.handle}` });
    busy = false; const href = `/messages/${encodeURIComponent(man.id)}`;
    if (r.state === 'done') done = { href, line: `Sent to ${man.name}.` };
    else if (r.state === 'waits') done = { href, line: 'Not sent yet. It is kept on this phone and goes when you open your messages with signal.' };
    else return say(r.state === 'unkept' ? `${why('offline')} Sending it again is safe: it arrives once.` : r.reason === 'pro_gone' ? "Not sent. This professional can't be booked on MCSA now." : `Not sent. ${why(r.reason)}`);
    await tick(); document.getElementById('sent')?.focus();
  }
  async function outside() {
    if (!data.pro) return;
    const url = `${page.url.origin}/pros/${encodeURIComponent(data.pro.handle)}`, text = WORDS.replace(' Their card is below.', '');
    try {
      if (navigator.share) { await navigator.share({ text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`); await say('Copied. Paste it where you want it.');
    } catch (err) { if ((err as Error)?.name !== 'AbortError') await say(`Your phone didn't let us share it. The address is ${url}`); }
  }
</script>

<svelte:head><title>{data.pro ? `${data.pro.handle}, a professional` : 'A professional'} · Men's Conference SA</title><meta name="robots" content="noindex" /></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="N110" data-state={data.state}>
    {#if data.state === 'down'}<h1>A professional</h1><PageState state="error" what="this card" retry={() => location.reload()} />
    {:else if !data.pro}
      <h1>This professional is not on MCSA now</h1>
      <p>They may have stopped, or be on a break.</p>
      <a class="lk-btn" href="/?screen=experts">See who you can book</a>
    {:else}
      {@const p = data.pro}
      <h1>{p.handle}</h1>
      <p class="lede">{p.profession}. A person at MCSA checked their registration.</p>
      <dl>
        {#if p.languages.length}<div><dt>Languages</dt><dd>{p.languages.join(', ')}</dd></div>{/if}
        {#if p.topics.length}<div><dt>Can help with</dt><dd>{p.topics.join(', ')}</dd></div>{/if}
        {#if p.modes.length}<div><dt>Talks by</dt><dd>{p.modes.join(', ')}</dd></div>{/if}
      </dl>
      {#if p.bio}<p class="words">{p.bio}</p>{/if}
      <a class="lk-btn" href="/?screen=experts">Book on MCSA</a>

      {#if !data.mine}
        <h2>Refer a brother</h2>
        <p>No session details are shared. He sees this card and that it came from you. It doesn't say whether you know them or booked them. The professional isn't told, and is never paid for it.</p>
        <p class="said" role="status">{said}</p>
        {#if done}<h3 id="sent" tabindex="-1">{done.line}</h3><a class="lk-btn" href={done.href}>Open the conversation</a>
          <button type="button" class="lk-btn ghost" onclick={open}>Send it to another brother</button>
        {:else if view === 'shut'}
          {#if data.signedIn}<button type="button" class="lk-btn ghost" onclick={open}>Send to a brother</button>{:else}<a class="lk-btn ghost" href="/signin">Sign in to send it to a brother</a>{/if}
        {:else if view !== 'ok'}<PageState state={view} what="your conversations" retry={open} />
        {:else if !men.length}<p id="send-h" tabindex="-1">You have no conversation with a brother yet. You can still share the card outside MCSA.</p>
        {:else}
          <form onsubmit={send}>
            <label for="ref-to" id="send-h" tabindex="-1">Which brother?</label>
            <select id="ref-to" bind:value={to}><option value="" disabled>Pick one</option>{#each men as m (m.id)}<option value={m.id}>{m.name}</option>{/each}</select>
            <button type="submit" class="lk-btn" aria-disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
          </form>
        {/if}
        <button type="button" class="lk-btn ghost" onclick={outside}>Share outside MCSA</button>
        <p class="small">Outside MCSA, the app you share with can see it, and so can anybody he shows it to.</p>
      {/if}
    {/if}
  </main>
</LookPage>

<style>
  main, form { display: flex; flex-direction: column; gap: 14px; }
  main { max-width: 640px; margin: 0 auto; padding: 28px 22px 48px; }
  h1, h2, h3, p, dl, dd { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  h3:focus, label:focus, p:focus { outline: none; }
  dl { display: flex; flex-direction: column; gap: 10px; }
  dt, label { font-weight: 600; }
  .words { white-space: pre-wrap; }
  select { box-sizing: border-box; width: 100%; min-height: 48px; padding: 12px 14px; border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-ink); font: inherit; font-size: calc(16px * var(--lk-a)); }
  .small { font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .said { font-weight: 600; }
  .said:empty { position: absolute; }
</style>
