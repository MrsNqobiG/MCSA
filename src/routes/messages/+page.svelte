<!-- A19 Inbox, with A21 (its lock) and the waiting "Can we talk?" requests (MS-01..MS-04). F17 (22 Dec 2026): a page of its
     own for signed-in men, from GET /api/dm. Filters: All, Brothers, MCSA & experts (operator, 25 Oct, Q37). The lock gates
     starting a conversation, never reading one he already has.
     G110 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ago } from '$lib/post-client';
  import { keepInbox, mark, onlyFor, onPhone, sendWaiting, takeBack, tell, waitingFor, type Kept } from '$lib/message-store';
  import { loadInbox, why, type Inbox } from '$lib/talk-client';

  const FILTERS = [['all', 'All'], ['brothers', 'Brothers'], ['staff', 'MCSA & experts']] as const;
  let box = $state<Inbox | null>(null);
  let filter = $state<(typeof FILTERS)[number][0]>('all');
  let said = $state('');
  const rows = $derived(box?.state === 'ok' ? box.threads.filter((t) => filter === 'all' || t.expert === (filter === 'staff')) : []);
  const asks = $derived(box?.state === 'ok' && filter !== 'staff' ? box.requests : []);
  const more = $derived(box?.state === 'ok' && !!box.more);
  const locked = $derived(box?.state === 'ok' && !box.unlocked);

  let away = $state(0); // no answer from MCSA: when this phone last saw the inbox
  let last = 0; // the last time it really loaded, on this page
  let waits = $state<Map<string, string>>(new Map()); // conversations with a message that hasn't gone
  const tags = (all: Kept[]) => new Map(all.flatMap((w) => (w.kind === 'send' ? [[w.thread, w.no ? 'Not sent' : 'Not sent yet'] as const] : [])));
  let stuck = $state<Extract<Kept, { kind: 'send' }>[]>([]); // a clear no: shown here, because the conversation may not be in the list any more
  function show(all: Kept[]) { waits = tags(all); stuck = all.flatMap((w) => (w.kind === 'send' && w.no ? [w] : [])); }
  let sure = $state(0); // F215: his own words are never gone on one press
  async function letGo(id: number) {
    const ok = await takeBack(id).then(() => true, () => false);
    if (ok) stuck = stuck.filter((w) => w.id !== id);
    await tick(); document.getElementById('inbox-h')?.focus();
    await say(ok ? 'Gone from this phone.' : "This phone couldn't do that. Try again in a moment.");
  }
  async function say(words: string) { said = ''; await tick(); said = words; }
  let run = 0, pages = 1;
  let busy = $state(false);
  async function load(asked = false) {
    const nth = ++run, at = mark(), b = await loadInbox(fetch, pages);
    if (nth !== run) return;
    if (b.state === 'ok') {
      box = b; away = 0; last = Date.now();
      await keepInbox(b.me, b.threads, b.unlocked, at).catch(() => {}); // and anything of another man goes from this phone
      const w = await sendWaiting(fetch, b.me).catch(() => null);
      show(await waitingFor(b.me).catch(() => []));
      if (w && tell(w)) {
        await say(tell(w));
        const now = await loadInbox(fetch, pages);
        if (nth === run && now.state === 'ok') { box = now; await keepInbox(now.me, now.threads, now.unlocked, at).catch(() => {}); }
      } else if (asked) await say('Your inbox is up to date.');
      if (asked) document.getElementById('inbox-h')?.focus(); // the button he pressed has gone
    } else if (b.state === 'error') {
      if (last) away = last;
      else if (!away) {
        const p = await onPhone().catch(() => null);
        if (nth !== run) return;
        if (p?.at) { box = { state: 'ok', me: p.who, unlocked: p.unlocked, marks: [], threads: p.threads, requests: [], canAsk: false }; away = p.at; show(p.waiting); } else box = b;
      }
      if (asked && away) await say('Still no answer from MCSA.');
    } else { // a real answer: the phone's copy is not shown over it
      if (b.state === 'signed_out') await onlyFor(null).catch(() => {});
      box = b; away = last = 0; show([]);
    }
  }
  /** F487: one page further back. What was there stays, and he goes on at the first one that is new. */
  async function older() {
    if (busy) return;
    const had = rows.length;
    busy = true; pages++; await load(); busy = false; await tick();
    const next = document.querySelectorAll<HTMLElement>('#talks + ul a')[had];
    if (next) next.focus(); else if (!away) await say('Nothing older here.');
  }
  onMount(() => {
    void load();
    if (page.url.searchParams.has('removed')) { said = 'Removed from your inbox. He is not told.'; void goto('/messages', { replace: true, shallow: true }); } // said once: not again when he reloads
    const back = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); };
  });
</script>

<svelte:head><title>Inbox · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="inbox lk-open" data-screen-code={locked && !rows.length ? 'A21' : 'A19'} data-state={box?.state ?? 'loading'}>
  <h1 id="inbox-h" tabindex="-1">Inbox</h1>
  <p role="status" class="said">{said}</p>
  <p role="status" class="old">{#if away}MCSA didn't answer. This is your inbox as this phone last saw it, {ago(new Date(away).toISOString())}.{#if !last}{' '}"Can we talk?" requests are not shown.{/if}{/if}</p>
  {#if away}<button type="button" class="lk-btn ghost wide" onclick={() => load(true)}>Try again</button>{/if}
  {#if box?.state === 'ok'}
    <div class="lk-seg filters" role="group" aria-label="Show">
      {#each FILTERS as [id, label] (id)}<button type="button" aria-pressed={filter === id} onclick={() => (filter = id)}>{label}</button>{/each}
    </div>
    {#if stuck.length}
      <section aria-labelledby="stuck"><h2 id="stuck">Not sent</h2>
        <ul class="list">{#each stuck as w (w.id)}<li class="panel"><p><b>To {w.handle}</b></p><p class="words">{w.body}</p><p class="small">{why(w.no ?? '')}</p>
          {#if sure === w.id}<p id="sure-{w.id}" tabindex="-1">Remove these words from this phone? They can't be brought back.</p>
            <button type="button" class="lk-btn ghost sm" onclick={() => letGo(w.id)}>Yes, remove them</button>
            <button type="button" class="lk-btn ghost sm" onclick={async () => { sure = 0; await tick(); document.getElementById(`go-${w.id}`)?.focus(); }}>Keep them</button>
          {:else}<button type="button" class="lk-btn ghost sm" id="go-{w.id}" onclick={async () => { sure = w.id; await tick(); document.getElementById(`sure-${w.id}`)?.focus(); }}>Remove<span class="vh"> what you wrote to {w.handle}</span></button>{/if}</li>{/each}</ul>
      </section>
    {/if}
    {#if asks.length}
      <section aria-labelledby="asks"><h2 id="asks">Can we talk?</h2>
        <ul class="list">
          {#each asks as r (r.id)}<li><a href="/messages/requests/{r.id}"><span class="top"><b>{r.handle}</b><time datetime={r.at}>{ago(r.at)}</time></span><span class="last">{r.mine ? 'You asked. Waiting for his answer.' : 'He asked if you can talk.'}</span></a></li>{/each}
        </ul>
      </section>
    {/if}
    {#if rows.length}
      <section aria-labelledby="talks"><h2 id="talks">Conversations</h2>
        <ul class="list">
          {#each rows as t (t.id)}<li><a href="/messages/{t.id}" class:unread={t.unread}><span class="top"><b>{t.handle}</b>{#if t.expert}<span class="tag">Pro</span>{/if}{#if t.unread}<span class="tag">New</span>{/if}{#if waits.has(t.id)}<span class="tag">{waits.get(t.id)}</span>{/if}<time datetime={t.lastAt}>{ago(t.lastAt)}</time></span><span class="last">{t.last || 'No messages yet.'}</span></a></li>{/each}
        </ul>
      </section>
    {:else if filter !== 'staff' && !asks.length && !more}
      {#if locked}
        <section class="panel"><h2>Inbox opens once you've been in the Firesides a bit.</h2>
          <p>It keeps this place safe. Post twice in a Fireside and it opens. After that you can ask a man you've answered, or who answered you, if he wants to talk.</p>
          <a class="lk-btn wide" href="/?screen=rooms">Find a Fireside</a></section>
      {:else}
        <p role="status">No conversations yet.{#if box.canAsk}{' '}Open a post or reply by a man you've had an exchange with, and ask him if you can talk.{/if}</p>
        <a class="lk-btn ghost wide" href="/?screen=rooms">Find a Fireside</a>
      {/if}
    {/if}
    {#if more && !away}<button type="button" class="lk-btn ghost wide" aria-disabled={busy} onclick={older}>{busy ? 'Getting more…' : 'Show older conversations'}</button>{/if}
    {#if filter === 'staff'}
      {#if !rows.length && !more}<p role="status">No messages about a session yet.</p>{/if}
      <ul class="list"><li><a href="/messages/notices"><b>Staff notices</b><span class="last">Decisions about something you posted, with the reason</span></a></li>
        <li><a href="/profile/pros"><b>My pros and sessions</b><span class="last">What you booked, and when</span></a></li></ul>
    {/if}
    <p class="small">Who can write to you: a man once you both agreed, your crew, your grootman or mentee, and anyone you have a confirmed session with. No moderator reads your messages here.</p>
  {:else}<PageState state={box?.state ?? 'loading'} what="your messages" retry={() => { box = null; void load(); }} />{/if}
  <p class="links"><a href="/?screen=home">Home</a> <a href="/messages/receipts">Read receipts</a> <a href="/settings/blocked">Men you blocked</a></p>
</main>
</LookPage>

<style>
  .said { margin: 0; font-weight: 700; }
  .words { overflow-wrap: anywhere; white-space: pre-wrap; }
  .old { margin: 0; }
  .said:empty, .old:empty { position: absolute; }
  h1:focus { outline: none; }
  .inbox { display: flex; flex-direction: column; gap: var(--rel-md); }
  .filters { flex-wrap: wrap; }
  .filters button { min-height: 48px; padding: 0 14px; }
  .list { list-style: none; margin: 8px 0 0; padding: 0; border-top: 1px solid var(--lk-hair); }
  .list li { border-bottom: 1px solid var(--lk-hair); }
  .list a { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-height: 56px; padding: 14px 0; color: var(--t-text); text-decoration: none; }
  .top { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
  b { font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .list a b { font: 500 calc(26px * var(--lk-a)) / 1.1 var(--lk-display); }
  time { margin-left: auto; color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .last { color: var(--t-muted); font-size: calc(14.5px * var(--lk-a)); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
  .unread .last { color: var(--t-text); font-weight: 700; }
  .tag { padding: 2px 8px; border-radius: 3px; background: var(--t-wash); color: var(--t-ink); font-size: calc(12.5px * var(--lk-a)); font-weight: 700; }
  .panel { display: flex; flex-direction: column; gap: 12px; padding: 18px 0; }
  section.panel { border-top: 1px solid var(--lk-hair); }
  .panel h2 { margin: 0; font: 500 calc(32px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel p, .links, .small { margin: 0; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.5; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; min-width: 48px; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
