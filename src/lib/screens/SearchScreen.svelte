<!-- R8: A16 Search in the approved look. Today's words, tabs, results and handlers (v).
     U13: the design's "Recent searches" chips are gone: they were made-up words that did nothing, and keeping his real
     searches would store them on the phone (device-storage policy: no). The box has a name; "nothing matches" is a line,
     not a button that does nothing; the number of results is announced as it changes. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  let { v } = $props();
  const C = copy.additions;
  const found = $derived((v.searchResults ?? []).filter((/** @type {{ empty?: boolean }} */ r) => !r.empty));
  const none = $derived((v.searchResults ?? []).find((/** @type {{ empty?: boolean }} */ r) => r.empty));
</script>

<div class="lk" data-screen-label="A16 Search" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <label class="search"><Icon name="search" size={20} /><input type="search" aria-label={C.searchBoxName.value} placeholder="Search rooms, majita, posts" /></label>
  </div>
  <div class="lk-seg tabs">{#each v.searchTabs as st}<button aria-pressed={st.bg === 'var(--t-text)'} data-action="st.pick" onclick={st.pick}>{st.label}</button>{/each}</div>
  <div class="lk-scroll" tabindex="0">
    <h1 class="vh">{C.searchTitle.value}</h1>
    <p class="vh" role="status" data-search-count>{found.length === 1 ? C.searchOne.value : C.searchMany.value.replace('{n}', String(found.length))}</p>
    {#if none}
      <div class="lk-pad none" data-state="empty"><b>{none.title}</b><p>{none.sub}</p></div>
    {/if}
    {#if found.length}<div class="lk-card lk-rows results">
      {#each found as r}
        <button class="lk-row" data-action="r.open" onclick={r.open}>
          <span class="pic" style:border-radius={r.radius}><img src={r.av} alt="" width="44" height="44" /></span>
          <span class="tx"><b>{r.title}</b><small>{r.sub}</small></span>
          <span class="lk-label kind">{r.kind}</span>
        </button>
      {/each}
    </div>{/if}
    <p class="lk-note">Search never reaches private rooms or messages, and men who blocked you never appear.</p>
  </div>
</div>

<style>
  .search { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--rel-sm); min-height: 52px; padding: 0 16px; border-radius: 3px; background: var(--t-surface); color: var(--t-line); box-shadow: var(--lk-lift); }
  .search input { flex: 1; min-width: 0; border: 0; background: transparent; outline: none; font: inherit; font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .search input::placeholder { color: var(--t-line); }
  .search:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .tabs { padding: 14px 20px 0; }
  .tabs button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; white-space: nowrap; }
  .vh { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .none { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
  .none b { font-size: calc(16px * var(--lk-a)); }
  .none p { font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .results { margin-top: 16px; }
  .pic { width: 44px; height: 44px; flex: none; overflow: hidden; background: var(--t-wash); }
  .pic img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .kind { color: var(--t-line); }
  .tx small { overflow-wrap: anywhere; }
</style>
