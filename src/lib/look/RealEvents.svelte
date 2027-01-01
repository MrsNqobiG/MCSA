<!-- N12 (F173): the events staff posted, as open rows. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { AREA_STORAGE_KEY, areaFromStorage } from '$lib/profile-settings.js';
  import { WHEN } from '$lib/sa-time';
  import { keepList } from '$lib/kept-lists';
  import type { EventCard } from '$lib/server/events';
  type Data = { events: EventCard[]; kinds: [string, string][]; provinces: string[]; province: string | null; kind: string | null; next: number | null };
  let { data }: { data: Data } = $props();
  const later = $derived(`/events?${new URLSearchParams({ ...(data.province ? { province: data.province } : {}), ...(data.kind ? { type: data.kind } : {}), pages: String(data.next) })}#e-${data.events.at(-1)?.id}`);
  let area = $state(''); // ST-25: only this phone knows it
  const near = (e: EventCard) => e.province === area || !e.province;
  const events = $derived(area && !data.province ? [...data.events.filter(near), ...data.events.filter((e) => !near(e))] : data.events);
  // F502: the whole list, for when there is no signal; never one he narrowed
  onMount(() => { if (!data.province && !data.kind) void keepList('events', events.map((e) => ({ t: e.title, d: [WHEN.format(new Date(e.from)), `${e.kind} · ${e.province ?? 'Online'}`, ...(e.off ? ['Called off'] : e.coming ? ["You said you're coming"] : [])] }))); });
  onMount(() => { try { area = areaFromStorage(localStorage.getItem(AREA_STORAGE_KEY)); } catch { /* storage blocked: every province as it comes */ } });
</script>

{#if area && !data.province}<p role="status">Showing {area} first, because you picked it. No GPS.</p>{/if}
<a class="clear" href="/settings/area">Pick your area</a>
<form method="GET" action="/events" class="find">
  <label>Province <select name="province"><option value="">All of South Africa</option>{#each data.provinces as p (p)}<option selected={data.province === p}>{p}</option>{/each}</select></label>
  <label>Type <select name="type"><option value="">Any</option>{#each data.kinds as [v, w] (v)}<option value={v} selected={data.kind === v}>{w}</option>{/each}</select></label>
  <button class="lk-btn">Show</button>
  {#if data.province || data.kind}<a class="clear" href="/events">Clear filters</a>{/if}
</form>
{#if data.events.length}
  <ul class="rows" aria-label="Events">
    {#each events as e (e.id)}<li id="e-{e.id}">
      <a href="/events/on/{e.id}">{e.title}</a>
      <span>{WHEN.format(new Date(e.from))}</span>
      <span class="meta">{e.kind} · {e.province ?? 'Online'}</span>
      {#if e.off}<b>Called off</b>{:else if e.coming}<b>✓ You said you're coming</b>{/if}
    </li>{/each}
  </ul>
  {#if data.next}<a class="clear" href={later}>Show later ones</a>{/if}
{:else}<p role="status">Nothing planned there yet. Online events show in every province.</p>{/if}

<style>
  .find { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
  .find label { display: flex; flex-direction: column; gap: 6px; font-weight: 600; flex: 1 1 200px; }
  select { min-height: 48px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: 3px; padding: 0 10px; width: 100%; min-width: 0; }
  .rows { list-style: none; margin: 0; padding: 0; }
  .rows li { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-bottom: 1px solid var(--t-line, var(--t-wash)); overflow-wrap: anywhere; }
  .rows a, .clear { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; color: var(--t-text); }
  .rows a { font-size: calc(18px * var(--lk-a)); }
  label { display: block; max-width: 100%; }
</style>
