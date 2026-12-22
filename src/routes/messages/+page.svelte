<!-- A19 Inbox, with A21 (its lock) and the waiting "Can we talk?" requests (MS-01..MS-04). F17 (22 Dec 2026): a page of its
     own for signed-in men, from GET /api/dm. Filters: All, Brothers, MCSA & experts (operator, 25 Oct, Q37). The lock gates
     starting a conversation, never reading one he already has. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ago } from '$lib/post-client';
  import { loadInbox, type Inbox } from '$lib/talk-client';

  const FILTERS = [['all', 'All'], ['brothers', 'Brothers'], ['staff', 'MCSA & experts']] as const;
  let box = $state<Inbox | null>(null);
  let filter = $state<(typeof FILTERS)[number][0]>('all');
  let said = $state('');
  const rows = $derived(box?.state === 'ok' ? box.threads.filter((t) => filter === 'all' || t.expert === (filter === 'staff')) : []);
  const asks = $derived(box?.state === 'ok' && filter !== 'staff' ? box.requests : []);
  const locked = $derived(box?.state === 'ok' && !box.unlocked);

  async function load() { const b = await loadInbox(fetch); if (b.state === 'ok' || box?.state !== 'ok') box = b; }
  onMount(() => {
    void load();
    if (page.url.searchParams.has('removed')) { said = 'Removed from your inbox. He is not told.'; void goto('/messages', { replace: true, shallow: true }); } // said once: not again when he reloads
    const back = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });
</script>

<svelte:head><title>Inbox · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="inbox" data-screen-code={locked && !rows.length ? 'A21' : 'A19'} data-state={box?.state ?? 'loading'}>
  <h1>Inbox</h1>
  <p role="status" class="said">{said}</p>
  {#if box?.state === 'ok'}
    <div class="lk-seg filters" role="group" aria-label="Show">
      {#each FILTERS as [id, label] (id)}<button type="button" aria-pressed={filter === id} onclick={() => (filter = id)}>{label}</button>{/each}
    </div>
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
          {#each rows as t (t.id)}<li><a href="/messages/{t.id}" class:unread={t.unread}><span class="top"><b>{t.handle}</b>{#if t.expert}<span class="tag">Pro</span>{/if}{#if t.unread}<span class="tag">New</span>{/if}<time datetime={t.lastAt}>{ago(t.lastAt)}</time></span><span class="last">{t.last || 'No messages yet.'}</span></a></li>{/each}
        </ul>
      </section>
    {:else if filter !== 'staff' && !asks.length}
      {#if locked}
        <section class="panel"><h2>Inbox opens once you've been in the Firesides a bit.</h2>
          <p>It keeps this place safe. Post twice in a Fireside and it opens. After that you can ask a man you've answered, or who answered you, if he wants to talk.</p>
          <a class="lk-btn wide" href="/?screen=rooms">Find a Fireside</a></section>
      {:else}
        <p role="status">No conversations yet.{#if box.canAsk}{' '}Open a post or reply by a man you've had an exchange with, and ask him if you can talk.{/if}</p>
        <a class="lk-btn ghost wide" href="/?screen=rooms">Find a Fireside</a>
      {/if}
    {/if}
    {#if filter === 'staff'}
      {#if !rows.length}<p role="status">No messages about a session yet.</p>{/if}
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
  .said:empty { position: absolute; }
  .inbox { display: flex; flex-direction: column; gap: var(--rel-md); }
  .filters { flex-wrap: wrap; }
  .filters button { min-height: 48px; padding: 0 14px; }
  .list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .list a { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-height: 56px; padding: 12px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); text-decoration: none; box-shadow: var(--lk-lift); }
  .top { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
  b { font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  time { margin-left: auto; color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .last { color: var(--t-muted); font-size: calc(14.5px * var(--lk-a)); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
  .unread .last { color: var(--t-text); font-weight: 700; }
  .tag { padding: 2px 8px; border-radius: 3px; background: var(--t-wash); color: var(--t-ink); font-size: calc(12.5px * var(--lk-a)); font-weight: 700; }
  .panel { display: flex; flex-direction: column; gap: 12px; padding: 18px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .panel h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel p, .links, .small { margin: 0; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.5; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
