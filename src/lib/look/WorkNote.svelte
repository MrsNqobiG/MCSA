<!-- N84 (F444): planned work on the app, as an admin typed it in. `full`: on its own page, where it also says there is none or that we could not look. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { WHEN } from '$lib/sa-time';
  import { SYSTEM_RESILIENCE } from '$lib/system-resilience.js';
  import type { Work } from '$lib/server/planned-work';
  let { full = false }: { full?: boolean } = $props();
  const copy = SYSTEM_RESILIENCE.maintenance;
  let got = $state<Omit<Work, 'id'> | null | 'down' | 'looking'>('looking');
  onMount(() => { void fetch('/api/maintenance', { signal: AbortSignal.timeout(8000) }).then(async (r) => { got = r.ok ? ((await r.json()) as { work: Work | null }).work : 'down'; }).catch(() => { got = 'down'; }); });
  const at = (d: string) => WHEN.format(new Date(d));
</script>

{#if got && typeof got === 'object'}
  <p class="wk" role={full ? 'status' : undefined} data-work={got.state}><b>{copy[got.state]}</b>{#if got.state !== 'over'}{' '}{copy.what[got.what]} {at(got.from)} to {at(got.to)}. {copy.waits}{/if}{#if !full}{' '}<a href="/system/maintenance">More about this</a>{/if}</p>
{:else if full}<p class="wk" role="status">{got === null ? copy.none : got === 'down' ? copy.lead : 'Looking…'}</p>{/if}

<style>
  .wk { margin: 0; line-height: 1.5; font-size: calc(16px * var(--access-text, var(--lk-a, 1))); overflow-wrap: anywhere; }
  a { display: inline-flex; align-items: center; min-height: 48px; color: inherit; font-weight: 700; }
</style>
