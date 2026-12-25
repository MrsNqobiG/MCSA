<!-- F7: the four picks a crew is matched on (N87, N88). Nothing is picked for him; only these four are used. -->
<script lang="ts">
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import type { Picks } from '$lib/crews-client';
  let { picks = $bindable() }: { picks: Picks } = $props();
  const c = CREWS_COMMUNITY.crews;
</script>

<fieldset class="grp"><legend>Theme</legend><div class="chips">
  {#each c.themes.filter((t) => !('open' in t) || t.open !== false) as t (t.id)}<button type="button" class="chip" aria-pressed={picks.theme === t.id} onclick={() => (picks.theme = t.id)}>{t.label}{t.sensitive ? ' (private theme)' : ''}</button>{/each}
</div></fieldset>
<fieldset class="grp"><legend>Language</legend><div class="chips">
  {#each c.languages as l (l)}<button type="button" class="chip" aria-pressed={picks.language === l} onclick={() => (picks.language = l)}>{l}</button>{/each}
</div></fieldset>
<fieldset class="grp"><legend>Weekly huddle time</legend><div class="chips">
  {#each c.times as t (t)}<button type="button" class="chip" aria-pressed={picks.time === t} onclick={() => (picks.time = t)}>{t}</button>{/each}
</div></fieldset>
<fieldset class="grp"><legend>Province (optional)</legend><div class="chips">
  {#each c.provinces as p (p)}<button type="button" class="chip" aria-pressed={picks.province === p} onclick={() => (picks.province = picks.province === p ? null : p)}>{p}</button>{/each}
</div></fieldset>

<style>
  .grp { border: 0; padding: 0; margin: 0; min-width: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 6px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.25 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
</style>
