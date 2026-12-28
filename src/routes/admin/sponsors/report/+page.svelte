<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME, FMT_DAY } from '$lib/sa-time';
  import { quarterName as name } from '$lib/quarter';
  import { LINES, say, HUDDLES_FROM, WHY_HIDDEN } from '$lib/sponsor-report-says';
  let { data, form } = $props();
  const at = (d: string | null) => (d ? FMT_DATE_TIME.format(new Date(d)) : ''), gone = 'an admin whose account is gone';
  const DID: Record<string, string> = { sent: 'Sent. A different admin must agree.', agreed: 'You agreed. Now make the link for the sponsor.', refused: 'You said no. The one who sent it can read why.', withdrawn: 'Taken back.', stopped: 'The link does not work any more.' };
  const STATE = { waiting: 'Waiting for a second admin', agreed: 'Agreed', refused: 'Not agreed', withdrawn: 'Taken back' };
  // F378: the answer to a press is this same page, so the press carries which sponsor and months are open. Without it the page fell back to the first sponsor, with another one's link above it
  const here = $derived(new URLSearchParams({ sponsor: data.sponsor?.id ?? '', quarter: data.quarter }).toString());
  const link = $derived(form && 'link' in form ? (form.link as string) : ''), message = $derived(form && 'message' in form ? (form.message as string) : '');
</script>

<!-- SP-05, N75 A sponsor's report (F368). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet table(t: { joined: number | null; sessions: number | null; huddles: number | null })}<dl>{#each LINES as [k, label] (k)}<div data-figure={k}><dt>{label}</dt><dd>{say(t[k])}</dd></div>{/each}</dl>{/snippet}
{#snippet press(action: string, label: string, id: string, quiet = false)}<form method="POST" action="?/{action}&{here}"><input type="hidden" name="id" value={id} /><input type="hidden" name="sponsor" value={data.sponsor?.id} /><button class={quiet ? 'ghost' : undefined}>{label}</button></form>{/snippet}
<svelte:head><title>Reports for sponsors</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="SP-05">
  <h1>Reports for sponsors</h1>
  {#if link}<div class="box" role="status"><p><b>Copy this link for {data.sponsor?.name} now. It is shown once.</b> Send it only to that sponsor's own contact. It works for {data.days} days.</p><p class="link" data-link>{link}</p></div>
  {:else if message}<p class="box" role="alert">{message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.sponsor}<p>No sponsors yet. Add one first.</p>
  {:else}
    <p>Three totals for one sponsor, for months that are over. Never who. One admin sends it, and a different admin agrees before a link can be made.</p>
    <p>{WHY_HIDDEN} The sponsor knows its own people, so "everybody" would give each of them away. {HUDDLES_FROM}</p>
    <h2>Build one</h2>
    <form method="GET" class="fields">
      <label>Sponsor<select name="sponsor">{#each data.sponsors as s (s.id)}<option value={s.id} selected={s.id === data.sponsor.id}>{s.name}</option>{/each}</select></label>
      <label>Which months<select name="quarter">{#each data.choices as q (q)}<option value={q} selected={q === data.quarter}>{name(q)}</option>{/each}</select></label><button class="ghost">Show</button></form>
    {#if data.live}<p>There is already a report for {name(data.quarter)}. It is in the list below.</p>
    {:else if data.totals}
      <section aria-label="Draft" data-draft={data.quarter}><p><b>Draft for {data.sponsor.name}, {name(data.quarter)}</b></p>{@render table(data.totals)}</section>
      {#if data.totals.joined === null}<p>Fewer than 10 men have joined, so there is nothing to send.</p>
      {:else}<form method="POST" action="?/send&{here}"><input type="hidden" name="sponsor" value={data.sponsor.id} /><input type="hidden" name="quarter" value={data.quarter} /><button>Send to a second admin</button></form>{/if}
    {/if}
    <h2>{data.sponsor.name}: sent</h2>
    {#each data.all as r (r.id)}<section class="one" aria-label="{name(r.quarter)}, {STATE[r.state]}" data-report={r.id} data-state={r.state}>
      <p><b>{name(r.quarter)}: {STATE[r.state]}.</b> Sent by {r.mine ? 'you' : (r.by ?? gone)}, {at(r.at)}.{r.decidedAt && r.state !== 'withdrawn' ? ` Decided by ${r.decidedBy ?? gone}, ${at(r.decidedAt)}.` : ''}</p>
      {#if r.note}<p>Why not: {r.note}</p>{/if}
      {@render table(r)}
      {#if r.state === 'waiting' && r.mine}<p>A different admin must decide this.</p>{@render press('back', 'Take it back', r.id, true)}
      {:else if r.state === 'waiting'}{@render press('yes', 'Agree: the sponsor may read it', r.id)}
        <form method="POST" action="?/no&{here}" class="fields"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="sponsor" value={data.sponsor.id} /><label>Why not (the one who sent it can read this)<input name="note" required maxlength={data.most} /></label><button class="ghost">Say no</button></form>
      {:else if r.state === 'agreed'}<p>{r.linkUntil ? `The link works until ${FMT_DAY.format(new Date(r.linkUntil))}. A new link stops this one.` : 'No link works now.'}</p>{@render press('link', r.linkUntil ? 'Make a new link' : 'Make the link', r.id, !!r.linkUntil)}{#if r.linkUntil}{@render press('stop', 'Stop the link', r.id, true)}{/if}{/if}
    </section>{:else}<p>None yet.</p>{/each}
  {/if}
  <a class="back" href="/admin/sponsors">Sponsors and codes</a>
  <a class="back" href="/admin/releases">Data releases</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  dl { margin: 0; } dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  dt { min-width: 0; overflow-wrap: anywhere; } dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
  .one { padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; } .link { overflow-wrap: anywhere; user-select: all; }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; } .fields label, .fields input, select { display: block; width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
