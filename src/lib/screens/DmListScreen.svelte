<svelte:options css="injected" />
<!-- R7: A19 Inbox (and A21, its locked state) in the approved look. Today's words, filters, threads, the earned-unlock
     wall and every handler come from the same view model (v); only the look is new. G116
     (docs/design/fire-2026-12-25): open rows; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  import Brand from '$lib/look/Brand.svelte';
  let { v } = $props();
  // U3: the filter he is on, from the design's own segmented buttons (the pressed one)
  const current = $derived(v.dmFilters?.find((/** @type {{bg:string}} */ f) => f.bg === 'var(--t-text)'));
</script>

<div class="lk lk-open" data-screen-label="A19 DM list" data-motion>
  <div class="brandbar"><Brand size={28} /></div>
  <div class="lk-bar nobrand"><div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Inbox</div></div><a class="lk-chip notices" href="/messages/notices">Staff notices</a></div>
  {#if v.dmOpen}
    <div class="tools">
      <label class="search"><Icon name="search" size={20} /><input placeholder="Search messages" /></label>
      <div class="lk-seg filters">{#each v.dmFilters as f}<button aria-pressed={f.bg === 'var(--t-text)'} data-action="f.pick" onclick={f.pick}>{f.label}</button>{/each}</div>
    </div>
  {/if}
  {#if v.dmLocked}
    <div class="locked" data-screen-label="A21 DM locked">
      <span class="lk-stack faded">{#each v.lockedAvs as a}<img src={a} alt="" width="44" height="44" />{/each}</span>
      <div class="lt" role="heading" aria-level="1">Inbox opens once you've been in the rooms a bit.</div>
      <p class="lk-sub">It keeps this place safe. You'll only ever message majita you've already talked with in a room.</p>
      <div class="marks" aria-hidden="true">{#each v.unlockMarks as u}<i style:background={u.color}></i>{/each}</div>
      <button class="lk-btn" data-action="goRooms" onclick={v.goRooms}>Find a room</button>
    </div>
  {/if}
  {#if v.dmOpen}
    <div class="lk-scroll" tabindex="0">
      {#if v.dmThreads.length === 0}
        {#if current && current.label !== 'All'}
          <EmptyState icon="message" text={C.emptyFilter.value.replace('{filter}', current.label)} action="f.pick" cta={C.emptyShowAll.value} onclick={v.dmFilters[0].pick} />
        {:else}
          <EmptyState icon="message" text={C.inboxEmpty.value} action="goRooms" cta={C.inboxEmptyCta.value} onclick={v.goRooms} />
        {/if}
      {:else}
      <div class="lk-rows list">
        {#each v.dmThreads as d}
          <button class="lk-row" data-action="d.open" onclick={d.open}>
            <span class="ring" style:--ring={d.mood}><img src={d.av} alt="" width="46" height="46" /></span>
            <span class="tx"><span class="top"><b>{d.name}</b><span class="lk-meta">{d.time}</span></span><small>{d.last}</small></span>
          </button>
        {/each}
      </div>
      {/if}
      <p class="lk-note">Only majita you've talked with in a room, or an expert who reached out first. The colour ring is how he's doing today.</p>
    </div>
  {/if}
</div>

<style>
  .brandbar { padding: 48px 18px 0; }
  .lk-bar.nobrand { padding-top: 10px; flex-wrap: wrap; }
  .nobrand .lk-titles { min-width: min-content; } /* at large text "Staff notices" moves under "Inbox", never beside its letters */
  .tools { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 14px var(--lk-m) 12px; }
  .search { display: flex; align-items: center; gap: var(--rel-sm); min-height: 52px; padding: 0 16px; border-radius: 3px; background: var(--t-surface); color: var(--t-line); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .search input { flex: 1; min-width: 0; border: 0; background: transparent; outline: none; font: inherit; font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .search input::placeholder { color: var(--t-line); }
  .search:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .filters button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; }
  .locked { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--rel-md); padding: 0 32px 140px; text-align: center; }
  .faded img { width: 44px; height: 44px; filter: grayscale(1); opacity: 0.7; }
  .lt { font: 500 calc(26px * var(--lk-a)) / 1.1 var(--lk-display); text-wrap: balance; }
  .marks { display: flex; gap: var(--rel-xs); }
  .marks i { width: 26px; height: 8px; border-radius: 3px; }
  .ring { width: 52px; height: 52px; flex: none; border-radius: 50%; padding: 2.5px; background: var(--ring); }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: var(--rel-sm); }
  .list { border-block: 1px solid var(--lk-hair); }
  .list .lk-row { padding: 16px var(--lk-m); }
  .list .top b { min-width: 0; overflow-wrap: anywhere; font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); }
</style>
