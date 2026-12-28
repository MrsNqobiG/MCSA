<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  import type { Item } from '$lib/server/content-list';
  let { data } = $props();
  const KIND = { lesson: 'Lesson', talk: 'Live talk', event: 'Event', partner: "Partner's listing" }, MANY = { lesson: 'Lessons', talk: 'Live talks', event: 'Events', partner: "Partners' listings" };
  const STAGE = { admin: 'Waiting for you', look: 'With a professional', live: 'Men can see it', over: 'Over or taken off' };
  const to = (i: Item) => (i.kind === 'lesson' ? (i.partner ? `/admin/lessons/partner/${i.id}` : i.stage === 'look' && !i.sensitive ? null : `/admin/lessons/${i.id}`) : i.kind === 'talk' ? '/admin/talks' : i.kind === 'event' ? '/admin/events' : `/admin/partners/${i.id}`);
  const what = (i: Item) => [KIND[i.kind] + (i.partner && i.kind === 'lesson' ? ' from a partner' : ''), i.by ? `by ${i.by}` : '', i.kind === 'event' ? `on ${FMT_DAY.format(new Date(i.at))}` : `last changed ${FMT_DAY.format(new Date(i.at))}`].filter(Boolean).join(', ');
  const q = (o: { stage?: string; kind?: string | null; page?: number }) => { const p = new URLSearchParams({ stage: o.stage ?? data.stage }), k = o.kind === undefined ? data.kind : o.kind; if (k) p.set('kind', k); if (o.page && o.page > 1) p.set('page', String(o.page)); return `?${p}`; };
  const unread = $derived(data.names.filter((n) => n.ok === null).length);
  const c = $derived(data.c), last = $derived(Math.max(1, Math.ceil((c?.total ?? 0) / data.size)));
</script>

<!-- N70 Content management (F373). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>What men can read</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N70">
  <h1>What men can read</h1>
  {#if !c}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <p>Lessons, live talks, events and partners' listings in one place, and where each one stands.</p>
    <nav aria-label="Where it stands"><ul class="pick">{#each ['admin', 'look', 'live', 'over'] as const as s (s)}<li><a href={q({ stage: s, page: 1 })} aria-current={s === data.stage ? 'page' : undefined}>{STAGE[s]} ({c.counts[s]})</a></li>{/each}</ul></nav>
    <form method="GET" class="fields"><input type="hidden" name="stage" value={data.stage} /><label>Which kind<select name="kind"><option value="">Every kind</option>{#each Object.entries(MANY) as [k, l] (k)}<option value={k} selected={k === data.kind}>{l}</option>{/each}</select></label><button class="ghost">Show</button></form>
    {#if data.kind}<a class="back" href={q({ kind: null, page: 1 })}>Show every kind</a>{/if}
    <h2>{STAGE[data.stage]}{data.kind ? `: ${MANY[data.kind].toLowerCase()}` : ''}</h2>
    {#if c.items.length}<ul class="rows">{#each c.items as i (i.id)}{@const href = to(i)}<li data-item={i.id} data-kind={i.kind}>{#if href}<a class="back" {href}>{i.title}</a>{:else}<b class="plain">{i.title}</b>{/if}<span>{what(i)}.{i.sensitive ? ' Marked sensitive: a clinician must sign before it can go live.' : ''}</span></li>{/each}</ul>
      <p>{c.total} here.{last > 1 ? ` Page ${data.page} of ${last}.` : ''}</p>
    {:else}<p>{data.page > 1 ? 'Nothing on this page.' : 'Nothing here now.'}</p>{/if}
    {#if data.page < last}<a class="back" href={q({ page: data.page + 1 })}>More</a>{/if}{#if data.page > 1}<a class="back" href={q({ page: 1 })}>Back to the first page</a>{/if}
    <h2>Names for the crew awards</h2>
    <p>A person reads every name before a crew can use it.{unread ? ` ${unread === 1 ? 'One waits' : `${unread} wait`} for a yes or no.` : ''} <a href="/moderate">Decide on the moderator desk</a></p>
    <ul class="rows" data-award-names>{#each data.names as n (n.name)}<li><b class="plain">{n.name}</b><span>{n.ok === null ? 'Not read yet.' : `${n.ok ? 'In use' : 'Left out'}, by ${n.by ?? 'somebody who no longer works here'}, ${FMT_DAY.format(new Date(n.at ?? 0))}.`}</span></li>{/each}</ul>
    <p>{c.counts.draft === 1 ? 'One draft is' : `${c.counts.draft} drafts are`} still with the people who write them. A draft is theirs until they send it, so it is only counted here.</p>
  {/if}
  <a class="back" href="/admin/lessons">Lessons to publish</a>
  <a class="back" href="/admin/events">Post an event</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 8px 0; gap: 0; overflow-wrap: anywhere; } .plain { padding: 12px 0; }
  .plain-page .pick { display: flex; flex-direction: column; gap: 0; list-style: none; padding: 0; margin: 0; } .plain-page .pick li { border: 0; padding: 0; } .pick a { display: flex; align-items: center; min-height: 48px; } .pick a[aria-current] { font-weight: 700; text-decoration: none; }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; } .fields label, select { display: block; width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
