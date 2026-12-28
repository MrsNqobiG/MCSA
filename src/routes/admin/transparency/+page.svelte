<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import { quarterName as name } from '$lib/quarter';
  import type { Group } from '$lib/server/transparency';
  let { data, form } = $props();
  const at = (d: string | null) => (d ? FMT_DATE_TIME.format(new Date(d)) : '');
  const DID: Record<string, string> = { sent: 'Sent. A different admin must agree.', agreed: 'You agreed. Anybody can read it now.', refused: 'You said no. The one who sent it can read why.', withdrawn: 'Taken back.' };
  const STATE = { waiting: 'Waiting for a second admin', agreed: 'Public', refused: 'Not agreed', withdrawn: 'Taken back' };
</script>

<!-- N69 Transparency report builder (F230). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet table(figures: Record<string, number | null>, groups: Group[])}
  {#each groups as g (g.id)}
    <h3>{g.name}</h3>{#if g.men}<p>Men, not times. Only men whose "Research" switch is on, to the ten below. Shown to anybody at <a href="/indicators">What men did</a>.</p>{/if}
    <dl>{#each g.items as [k, label] (k)}<div data-figure={k}><dt>{label}</dt><dd>{figures[k] === null || figures[k] === undefined ? 'Not shown' : `${g.men ? 'About ' : ''}${figures[k]}`}</dd></div>{/each}</dl>
  {/each}
{/snippet}
<svelte:head><title>Transparency report</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N69">
  <h1>Transparency report</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>How often staff stepped in, and what men did with their own data. Totals only. One admin sends it and a different admin agrees. Once that admin agrees, anybody can read it, signed in or not, and it can't be taken back from here.</p>
    <p>"Not shown" means fewer than {data.least} (it can be none), or that most of them are one person. A total is also not shown when a part of it is not.</p>

    <h2>Build one</h2>
    <form method="GET" class="fields"><label>Which months<select name="quarter">{#each data.choices as q (q)}<option value={q} selected={q === data.quarter}>{name(q)}</option>{/each}</select></label><button class="ghost">Show</button></form>
    {#if data.live}<p>There is already a report for {name(data.quarter)}. It is in the list below.</p>
    {:else if data.figures}
      <section aria-label="Draft for {name(data.quarter)}" data-draft={data.quarter}>
        <p><b>Draft for {name(data.quarter)}</b></p>
        {@render table(data.figures, data.groups)}
      </section>
      {#if Object.values(data.figures).every((v) => v === null)}<p>There is nothing that can be shown for these months.</p>
      {:else}<form method="POST" action="?/send"><input type="hidden" name="quarter" value={data.quarter} /><button>Send to a second admin</button></form>{/if}
    {/if}

    <h2>Sent</h2>
    {#each data.all as r (r.id)}<section class="one" aria-label="{name(r.quarter)}, {STATE[r.state]}" data-report={r.quarter} data-state={r.state}>
      <p><b>{name(r.quarter)}: {STATE[r.state]}.</b> Sent by {r.mine ? 'you' : (r.by ?? 'an admin whose account is gone')}, {at(r.at)}.{r.decidedAt && r.state !== 'withdrawn' ? ` Decided by ${r.decidedBy ?? 'an admin whose account is gone'}, ${at(r.decidedAt)}.` : ''}</p>
      {#if r.note}<p>Why not: {r.note}</p>{/if}
      <details open={r.state === 'waiting'}><summary>The numbers</summary>{@render table(r.figures, r.groups)}</details>
      {#if r.state === 'waiting'}
        {#if r.mine}<p>A different admin must decide this.</p><form method="POST" action="?/back"><input type="hidden" name="id" value={r.id} /><button class="ghost">Take it back</button></form>
        {:else}
          <form method="POST" action="?/yes"><input type="hidden" name="id" value={r.id} /><button>Agree and make it public</button></form>
          <form method="POST" action="?/no" class="fields"><input type="hidden" name="id" value={r.id} /><label>Why not (the one who sent it can read this)<input name="note" required maxlength={data.most} /></label><button class="ghost">Say no</button></form>
        {/if}
      {/if}
    </section>{:else}<p>None yet.</p>{/each}
  {/if}
  <a class="back" href="/transparency">What anybody can read</a>
  <a class="back" href="/numbers">What we tell men about our numbers</a>
  <a class="back" href="/admin/approvals">Things that need two admins</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  dt { min-width: 0; overflow-wrap: anywhere; }
  dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
  .plain-page h3 { margin: 26px 0 0; }
  .one { padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
  .fields label, .fields input, select { display: block; width: 100%; max-width: 100%; box-sizing: border-box; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; text-decoration: underline; cursor: pointer; }
</style>
