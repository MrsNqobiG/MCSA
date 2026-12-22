<!-- R8: A16 Search in the approved look. Today's words, tabs, recent searches, results and handlers (v). -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A16 Search" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <label class="search"><Icon name="search" size={20} /><input placeholder="Search rooms, majita, posts" /></label>
  </div>
  <div class="lk-seg tabs">{#each v.searchTabs as st}<button aria-pressed={st.bg === 'var(--t-text)'} data-action="st.pick" onclick={st.pick}>{st.label}</button>{/each}</div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-sec"><div class="lk-label recent" role="heading" aria-level="1">{v.recentSearches.length ? 'Recent searches' : 'Search'}</div></div>
    {#if v.recentSearches.length}<div class="lk-chips">{#each v.recentSearches as q}{#if v.searchAgain}<button class="lk-chip" data-action="searchAgain" onclick={() => v.searchAgain(q)}>{q}</button>{:else}<span class="lk-chip quiet">{q}</span>{/if}{/each}
      {#if v.clearSearches}<button class="lk-chip quiet" data-action="clearSearches" onclick={(e) => { v.clearSearches(); e.currentTarget.closest('.lk')?.querySelector('input')?.focus(); }}>Clear recent searches</button>{/if}</div>{/if}
    <div class="lk-card lk-rows results">
      {#each v.searchResults as r}
        <button class="lk-row" data-action="r.open" onclick={r.open}>
          <span class="pic" style:border-radius={r.radius}><img src={r.av} alt="" width="44" height="44" /></span>
          <span class="tx"><b>{r.title}</b><small>{r.sub}</small></span>
          <span class="lk-label kind">{r.kind}</span>
        </button>
      {/each}
    </div>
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
  .recent { font-size: calc(10.5px * var(--lk-a)); }
  .quiet { box-shadow: none; background: var(--t-wash); cursor: default; }
  .results { margin-top: 16px; }
  .pic { width: 44px; height: 44px; flex: none; overflow: hidden; background: var(--t-wash); }
  .pic img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .kind { color: var(--t-line); }
  .tx small { overflow-wrap: anywhere; }
</style>
