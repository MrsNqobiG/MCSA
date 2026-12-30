<svelte:options css="injected" />
<!-- R8: A17 Saved in the approved look. Today's words, items and handlers (v).
     G111 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  let { v } = $props();
  // review U9: when he removes a post its row (and the button he pressed) goes; focus moves to the list, never lost
  /** @type {HTMLElement | undefined} */ let list = $state();
  let refocus = false;
  $effect(() => { void v.saved.length; if (refocus && list && !list.contains(document.activeElement)) { refocus = false; list.focus(); } });
</script>

<div class="lk lk-open" data-screen-label="A17 Saved" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Saved</div><p class="lk-sub">Only you can see this. Nobody is told you saved it.</p></div>
  </div>
  <div class="lk-scroll list" tabindex="0" bind:this={list}>
    <!-- U9: signed in, the list is his, from the server, with its state said in words; signed out, the design's rows -->
    {#if v.savedState === 'loading' && v.saved.length === 0}
      <p class="state" role="status" data-state="loading">{C.savedLoading.value}</p>
    {:else if v.savedState === 'error'}
      <div class="state err" role="alert" data-state="error"><p>{C.savedError.value}</p><button class="lk-btn ghost" data-action="retrySaved" onclick={v.retrySaved}>{C.savedRetry.value}</button></div>
    {:else if v.saved.length === 0}
      <EmptyState icon="bookmark" text={C.savedEmpty.value} action="goRooms" cta={C.findFireside.value} onclick={v.goRooms} />
    {/if}
    {#each v.saved as sv (sv.id ?? sv.text)}
      <article class="item">
        <div class="who"><img class="lk-av sm" src={sv.av} alt="" width="34" height="34" /><span class="lk-meta grow"><b>{sv.name}</b> · {sv.room}</span><span class="lk-label kind">{sv.kind}</span></div>
        <p class="txt">{sv.text}</p>
        {#if sv.open}<button class="lk-act" data-action="sv.open" onclick={sv.open}><Icon name="message" size={17} />{sv.kind === 'Reply' ? 'Open reply' : 'Open post'}</button>{/if}
        {#if sv.remove}<button class="lk-act" data-action="sv.remove" onclick={() => { refocus = true; sv.remove(); }}><Icon name="bookmark" size={17} />{C.savedRemove.value}</button>{/if}
      </article>
    {/each}
  </div>
</div>

<style>
  .list { padding-top: 16px; }
  .item { margin: 0 var(--lk-m); padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; align-items: flex-start; gap: var(--rel-xs); }
  .who { width: 100%; display: flex; align-items: center; gap: var(--rel-sm); }
  .sm { width: 34px; height: 34px; }
  .grow { flex: 1; min-width: 0; }
  .grow b { color: var(--t-text); font-weight: 600; }
  .kind { color: var(--t-line); }
  .state { margin: 8px var(--lk-m); color: var(--t-muted); font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .state.err { display: flex; flex-direction: column; gap: var(--rel-sm); color: var(--t-text); }
  .state.err p { margin: 0; }
  .txt { font-size: calc(17.5px * var(--lk-a)); line-height: 1.45; overflow-wrap: anywhere; text-wrap: pretty; }
</style>
