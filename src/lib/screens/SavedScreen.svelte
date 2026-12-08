<!-- R8: A17 Saved in the approved look. Today's words, items and handlers (v). -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A17 Saved" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Saved</div><p class="lk-sub">Only you can see this. Nobody is told you saved it.</p></div>
  </div>
  <div class="lk-scroll list" tabindex="0">
    {#if v.saved.length === 0}<EmptyState icon="bookmark" text={C.savedEmpty.value} />{/if}
    {#each v.saved as sv}
      <article class="lk-card lk-pad item">
        <div class="who"><img class="lk-av sm" src={sv.av} alt="" width="34" height="34" /><span class="lk-meta grow"><b>{sv.name}</b> · {sv.room}</span><span class="lk-label kind">{sv.kind}</span></div>
        <p class="txt">{sv.text}</p>
      </article>
    {/each}
  </div>
</div>

<style>
  .list { padding-top: 16px; }
  .item { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .who { display: flex; align-items: center; gap: var(--rel-sm); }
  .sm { width: 34px; height: 34px; }
  .grow { flex: 1; min-width: 0; }
  .grow b { color: var(--t-text); font-weight: 600; }
  .kind { color: var(--t-line); }
  .txt { font-size: calc(16px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; }
</style>
