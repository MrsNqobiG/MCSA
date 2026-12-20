<!-- Batch 14 · N12 Events and conferences [P] (Gemini labelled it BM-16, which the spec uses for talks).
     Built with LookPage and the kit (EmptyState).
     Uses user-picked province from ST-25 (zero GPS tracking); Clear filters.
     Reviewed 19 Dec: code relabelled N12; the link to the missing /events/checkin (BM-19) removed; the unsourced
     "Core events are free" claim removed; links to routes not in this branch (/settings/area, /better-man/talks,
     /better-man/resources) removed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { AREA_STORAGE_KEY } from '$lib/profile-settings.js';
  import { BETTER_MAN_MORE, filterEventsCatalogue } from '$lib/better-man-more.js';

  const provinces = ['All', 'Western Cape', 'Gauteng', 'KwaZulu-Natal', 'Eastern Cape', 'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'];
  const kinds = ['All', 'In-person indaba', 'Online audio workshop', 'Community walk'];

  let province = $state('All');
  let kind = $state('All');
  let areaOrigin = $state('');

  const emptyProps = { icon: 'calendar', text: 'No events match those filters right now.' };
  const filtered = $derived(
    filterEventsCatalogue(BETTER_MAN_MORE.events, { province, kind })
  );

  onMount(() => {
    try {
      const raw = localStorage.getItem(AREA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { province?: string };
        if (parsed.province && provinces.includes(parsed.province)) {
          province = parsed.province;
          areaOrigin = `Pre-filtered to ${parsed.province} (picked by you in Settings, no GPS).`;
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  });

  function clearAll() {
    province = 'All';
    kind = 'All';
    areaOrigin = '';
  }
</script>

<svelte:head><title>Events &amp; indabas · Better Man</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="events-list" data-screen-code="N12" data-uses-gps="false">
    <p class="lk-label demo-chip" role="note">DEMO DATA · ZERO GPS</p>
    <h1>Events &amp; indabas</h1>
    <p class="lede">
      In-person indabas, community walks, and low-data audio workshops across South Africa.
    </p>

    {#if areaOrigin}
      <p class="notice" role="status">{areaOrigin}</p>
    {/if}

    <div class="top-acts">
      <a class="lk-btn wide" href="/events/linkups">Crew link-ups near you</a>
    </div>

    <section class="panel" aria-label="Filter events">
      <fieldset class="grp">
        <legend>Province (online events always stay shown)</legend>
        <div class="chips">
          {#each provinces as p (p)}
            <button type="button" class="chip" aria-pressed={province === p} onclick={() => (province = p)}>
              {p}
            </button>
          {/each}
        </div>
      </fieldset>

      <fieldset class="grp">
        <legend>Type</legend>
        <div class="chips">
          {#each kinds as k (k)}
            <button type="button" class="chip" aria-pressed={kind === k} onclick={() => (kind = k)}>
              {k}
            </button>
          {/each}
        </div>
      </fieldset>

      {#if filtered.hasFilters}
        <button type="button" class="lk-btn ghost wide" data-action="bm16.clear" onclick={clearAll}>
          Clear filters
        </button>
      {/if}
    </section>

    {#if filtered.items.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
        <button type="button" class="lk-btn ghost wide" onclick={clearAll}>Clear filters</button>
      </section>
    {:else}
      <ul class="list" aria-label="Upcoming events">
        {#each filtered.items as ev (ev.id)}
          <li class="panel highlight">
            <p class="meta">{ev.kind} · {ev.province} · {ev.cost}</p>
            <h2 class="etitle">{ev.title}</h2>
            <p class="meta">{ev.date}</p>
            <p class="body">{ev.summary}</p>
            <a class="lk-btn sm" href="/events/{encodeURIComponent(ev.id)}">View event</a>
          </li>
        {/each}
      </ul>
    {/if}

    <nav class="acts" aria-label="More in Better Man">
      <a class="lk-btn ghost wide" href="/better-man">Back to Better Man</a>
    </nav>
  </main>
</LookPage>

<style>
  .events-list { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .top-acts, .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 6px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.25 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .etitle { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
