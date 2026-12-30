<svelte:options css="injected" />
<!-- R8: A16 Search in the approved look. Today's words, tabs, recent searches, results and handlers (v).
     G111 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import { onMount, tick } from 'svelte';
  import { matching } from '$lib/learn-titles';
  import { read, send } from '$lib/recovered-client';
  import { searchView } from '$lib/mockup-runtime/search-view.js';
  let { v: from } = $props();
  const v = $derived(searchView(from));

  // F33: what he types stays on his phone. Only this button asks the server, for posts this phone has not got.
  let asked = $state(''), view = $state(''), found = $state(/** @type {{ id: string, handle: string, roomName: string, body: string, mine: boolean }[]} */ ([]));
  // F254: lessons, talks and events. The short list comes once when he opens search; what he types is matched on his phone.
  let titles = $state(/** @type {import('$lib/learn-titles').Title[] | null} */ (null)), noList = $state(false);
  onMount(async () => { const r = await read(fetch, '/api/learn/titles'); if (r.state === 'ok' && Array.isArray(r.body.list)) titles = r.body.list; else noList = true; });
  const all = $derived(v.searchTabs.some((/** @type {{ label: string, bg: string }} */ t) => t.bg === 'var(--t-text)' && t.label === 'All'));
  const typed = $derived((v.searchBox ?? '').trim()); // without an account too
  const learn = $derived(all && titles && typed.length > 1 ? matching(titles, typed).slice(0, 20) : []);
  const here = $derived(v.searchQ && asked === v.searchQ); // the answer is for the words in the box now
  const wanted = $derived(v.searchTabs.some((/** @type {{ label: string, bg: string }} */ t) => t.bg === 'var(--t-text)' && /^(All|Posts)$/.test(t.label)));
  // L829: thirty at a time. His place moves to the first new one, so he goes on from where he was.
  let list = $state(/** @type {HTMLElement | undefined} */ (undefined));
  async function more() {
    const from = v.searchResults.length;
    v.searchMore();
    await tick();
    /** @type {HTMLElement | undefined} */ (list?.children[from])?.focus();
  }
  async function everywhere() {
    const words = v.searchQ;
    if (here && view === 'busy') return;
    asked = words; view = 'busy'; found = [];
    const r = await send(fetch, 'POST', '/api/search', { words });
    if (asked !== words) return; // he asked for something else meanwhile
    found = r.ok && Array.isArray(r.body.posts) ? r.body.posts : [];
    view = r.ok ? 'ok' : r.reason === 'rate_limited' || r.reason === 'signed_out' ? r.reason : 'error';
  }
  const SAY = /** @type {Record<string, string>} */ ({ busy: 'Looking through all posts…', error: 'We could not look through all posts. Check your signal and try again.', rate_limited: 'That is a lot of searches. Try again in a few minutes.', signed_out: 'You are signed out. Sign in to search all posts.' });
</script>

<div class="lk lk-open" data-screen-label="A16 Search" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <label class="search"><Icon name="search" size={20} /><input placeholder="Search rooms, majita, posts" aria-label="Search rooms, majita, posts" value={v.searchBox ?? ''} /></label>
  </div>
  <div class="lk-seg tabs">{#each v.searchTabs as st}<button aria-pressed={st.bg === 'var(--t-text)'} data-action="st.pick" onclick={st.pick}>{st.label}</button>{/each}</div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-sec"><div class="lk-label recent" role="heading" aria-level="1">{v.recentSearches.length ? 'Recent searches' : 'Search'}</div></div>
    {#if v.recentSearches.length}<div class="lk-chips">{#each v.recentSearches as q}{#if v.searchAgain}<button class="lk-chip" data-action="searchAgain" onclick={() => v.searchAgain(q)}>{q}</button>{:else}<span class="lk-chip quiet">{q}</span>{/if}{/each}
      {#if v.clearSearches}<button class="lk-chip quiet" data-action="clearSearches" onclick={(e) => { v.clearSearches(); e.currentTarget.closest('.lk')?.querySelector('input')?.focus(); }}>Clear recent searches</button>{/if}</div>{/if}
    {#if learn.length}
      <section class="learn" aria-label="Lessons, talks and events"><div class="lk-rows results">
        {#each learn as l (l.href)}<a class="lk-row" href={l.href}><span class="tx"><b>{l.title}</b><small>{l.sub}</small></span><span class="lk-label kind">{l.kind}</span></a>{/each}
      </div></section>
    {:else if all && noList && typed.length > 1}<p class="lk-note" role="status">Lessons, talks and events could not be loaded. Check your signal and open search again.</p>{/if}
    {#if !(learn.length && v.searchResults[0]?.empty)}<div class="lk-rows results" bind:this={list}>
      {#each v.searchResults as r}
        <button class="lk-row" data-action="r.open" onclick={r.open}>
          <span class="pic" style:border-radius={r.radius}><img src={r.av} alt="" width="44" height="44" /></span>
          <span class="tx"><b>{r.title}</b><small>{r.sub}</small></span>
          <span class="lk-label kind">{r.kind}</span>
        </button>
      {/each}
    </div>{/if}
    {#if v.searchCount}<div class="all"><p class="lk-note" role="status" data-host="search-count">Showing {v.searchCount.shown} of {v.searchCount.total}.</p>
      {#if v.searchMore}<button class="lk-btn ghost" data-action="searchMore" onclick={more}>Show more results</button>{/if}</div>{/if}
    {#if v.expertsSay && v.expertsSay !== 'none' && v.searchQ && all}<div class="all" data-host="experts-say"><p class="lk-note" role="status">{v.expertsSay === 'loading' ? 'Still loading the experts…' : 'We could not load the experts, so none are in these results.'}</p>
      {#if v.expertsSay === 'error'}<button class="lk-btn ghost" data-action="expertsAgain" onclick={(e) => { /** @type {HTMLElement | null} */ (e.currentTarget.closest(".lk-scroll"))?.focus(); v.expertsAgain(); }}>Try again</button>{/if}</div>{/if}
    {#if v.searchQ?.length > 1 && wanted}
      <section class="all" aria-label="All posts">
        <button class="lk-btn ghost" data-action="searchAll" aria-disabled={here && view === 'busy'} onclick={everywhere}>Look through all posts</button>
        <p class="lk-note" role="status">{!here ? 'Only this button sends your words to MCSA. They are not kept.' : view === 'ok' ? (found.length ? `${found.length === 20 ? 'The newest 20' : found.length} ${found.length === 1 ? 'post has' : 'posts have'} these words.` : 'No post you can see has these words.') : SAY[view]}</p>
        {#if here && found.length}
          <div class="lk-rows results">
            {#each found as p (p.id)}<button class="lk-row" data-action="foundPost" onclick={() => v.openPost(p.id)}><span class="tx"><b>{p.body.length > 90 ? p.body.slice(0, 89).trimEnd() + '…' : p.body}</b><small>{p.mine ? 'You' : p.handle} · {p.roomName}</small></span><span class="lk-label kind">Post</span></button>{/each}
          </div>
        {/if}
      </section>
    {/if}
    <p class="lk-note">Search skips crews, messages and sensitive Firesides, and men who blocked you never appear. Looking for help? <a href="/help" data-sveltekit-reload>See the help numbers</a>.</p>
  </div>
</div>

<style>
  .search { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--rel-sm); min-height: 52px; padding: 0 16px; border-radius: 3px; background: var(--t-surface); color: var(--t-line); box-shadow: inset 0 0 0 1.5px var(--lk-hair); }
  .search input { flex: 1; min-width: 0; border: 0; background: transparent; outline: none; font: inherit; font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .search input::placeholder { color: var(--t-line); }
  .search:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .tabs { padding: 14px 20px 0; }
  .tabs button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; white-space: nowrap; }
  .recent { font-size: calc(10.5px * var(--lk-a)); }
  .quiet { box-shadow: none; background: var(--t-wash); cursor: default; }
  .results { margin: 16px var(--lk-m) 0; border-top: 1px solid var(--lk-hair); }
  .results:empty { display: none; }
  .results .lk-row { padding-inline: 0; border-bottom: 1px solid var(--lk-hair); }
  .results .lk-row + .lk-row { border-top: 0; }
  .results .tx b { font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); }
  .all { display: flex; flex-direction: column; align-items: stretch; padding: 16px var(--lk-m) 0; }
  .all .results { margin: 8px 0 0; width: 100%; }
  .lk-note a { color: inherit; display: inline-flex; align-items: center; min-height: 48px; }
  b { overflow-wrap: anywhere; }
  .pic { width: 44px; height: 44px; flex: none; overflow: hidden; background: var(--t-wash); }
  .pic img { width: 100%; height: 100%; display: block; object-fit: cover; }
  a.lk-row { color: inherit; text-decoration: none; }
  .kind { color: var(--t-line); }
  .tx small { overflow-wrap: anywhere; }
</style>
