<script lang="ts">
  // L951. Requests for a person that are still on men's phones, unsent. Counts by age, nothing about anyone. ⟦COPY-UNREVIEWED⟧ A staff surface: plain words.
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import type { StuckView } from '$lib/server/stuck-alerts';
  let { view }: { view: StuckView | null } = $props();
  const AGE: Record<string, string> = { '5m': '5 minutes or longer', '30m': '30 minutes or longer', '2h': '2 hours or longer', '1d': 'a day or longer' };
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d));
  const some = $derived(view?.ages.filter((a) => a.n > 0) ?? []);
</script>

<section aria-labelledby="stuck-h" data-stuck={view ? (some.length ? 'some' : 'none') : 'failed'}>
  <h2 id="stuck-h">Requests still on men's phones</h2>
  {#if !view}
    <p role="alert">This could not be loaded, so we can't tell if a request is stuck. Open the page again.</p>
  {:else}
    {#if view.unheardSince}<p role="alert"><b>No admin's phone has taken the alert of {at(view.unheardSince)}.</b> We keep trying. <a href="/expert/alerts">Set up your phone</a></p>{/if}
    {#if view.dayOpenSince}<p role="alert"><b>A request waited a day or longer.</b> Reported {at(view.dayOpenSince)}. This is a serious failure. Find out why, and write down what happened and what stops it now. There is no button for that here yet: whoever runs the server closes it, and it stays on this page until then.</p>{/if}
    {#if some.length}
      <p>Reported by phones in the last half hour, or up to 15 minutes before that. One phone can be in it more than once.</p>
      <ul>{#each some as a (a.age)}<li>{AGE[a.age]}: {a.n}</li>{/each}</ul>
    {:else}<p>No phone reported one in the last half hour.</p>{/if}
    <p>A phone with no signal can't report until it is back.</p>
    {#if !view.named}<p>A main and a backup person are not named yet, so every admin's phone is rung.</p>{/if}
  {/if}
</section>

<style>
  section { margin: 0 0 24px; overflow-wrap: anywhere; }
  h2 { font-size: 18px; margin: 0 0 8px; }
  p, ul { margin: 0 0 8px; }
  a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
