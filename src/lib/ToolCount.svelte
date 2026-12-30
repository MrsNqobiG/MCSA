<!-- F364 (PR-52): the counts as he sent them, the same for him and for his professional. A picture of all tools per week, and every number as text. -->
<script lang="ts">
  import { mondays, perWeek, sum, type ToolCount } from '$lib/tool-count.js';
  import { toolById } from '$lib/better-man-tools.js';
  import { FMT_DAY } from '$lib/sa-time';
  let { count, chartFrom, id }: { count: ToolCount; chartFrom: number; id: string } = $props();
  const week = $derived(perWeek(count)), all = $derived(sum(week)), top = $derived(Math.max(...week, 1)), days = $derived(mondays(count));
  const day = (i: number) => FMT_DAY.format(new Date(days[i] + 12 * 3_600_000)); // midday, so no time zone moves the day
</script>

<h3 id="{id}-t">Each tool, {week.length} weeks from {day(0)}</h3>
<table aria-labelledby="{id}-t"><thead><tr><th scope="col">Tool</th><th scope="col">Times</th><th scope="col">Weeks used</th></tr></thead>
  <tbody>{#each count.tools as t (t.tool)}<tr data-tool={t.tool}><th scope="row">{toolById(t.tool)?.name ?? 'A tool'}</th><td>{sum(t.n)}</td><td>{t.n.filter((n) => n > 0).length} of {t.n.length}</td></tr>{/each}</tbody></table>
{#if all < chartFrom}<p>Too few to show over time.</p>
{:else}
  <h3>All tools, week by week</h3>
  <svg viewBox="0 0 {week.length * 24} 60" aria-hidden="true" focusable="false">{#each week as n, i (i)}<rect x={i * 24 + 3} y={58 - (n / top) * 54} width="18" height={(n / top) * 54 + 2} />{/each}</svg>
  <details><summary>The numbers</summary><ul>{#each week as n, i (i)}<li>Week of {day(i)}: {n}</li>{/each}</ul></details>
{/if}

<style>
  h3 { margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 8px 8px 0; vertical-align: top; overflow-wrap: anywhere; font-weight: 400; }
  thead th { font-weight: 700; }
  td { font-variant-numeric: tabular-nums; }
  tbody tr { border-top: 1px solid var(--t-line, var(--line)); }
  svg { width: 100%; height: auto; display: block; fill: currentColor; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
  ul { margin: 0; padding-left: 20px; }
</style>
