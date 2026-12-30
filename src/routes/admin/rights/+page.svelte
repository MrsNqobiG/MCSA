<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), DAY = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), day = (d: string) => DAY.format(new Date(d + 'T00:00:00Z'));
  const KIND = { copy: 'Wants a copy of his data', correct: 'Wants something put right', delete: 'Wants his data deleted', stop: 'Wants us to stop using his data' } as const, WAY = { contact: 'The contact page', email: 'Email', letter: 'Letter or form', person: 'He told one of us' } as const;
  const END = { done: 'Done', refused: 'Refused', not_proved: 'He could not show it is his account', taken_back: 'He took it back' } as const, DID = { opened: 'Written down', taken: 'Took it on', note: 'Step', closed: 'Closed', reopened: 'Opened again' } as const;
  const HOW = { copy: 'He gets it himself: signed in, on the "Download my data" page. MCSA asks for his passphrase first.', correct: 'He changes his own words himself, signed in. Only what he can not change needs us.', delete: 'He does it himself: signed in, on the privacy page. That proves it is his account, and nobody can delete another man this way.', stop: 'He switches each use off himself, signed in, on the privacy page.' } as const;
  const clock = (left: number) => (left < 0 ? `${-left} ${left === -1 ? 'day' : 'days'} late` : left === 0 ? 'Due today' : `${left} ${left === 1 ? 'day' : 'days'} left`), state = (left: number) => (left < 0 ? 'late' : left <= data.soon ? 'soon' : 'ok');
  const one = $derived(data.one), kept = (box: string) => (form?.kept.box === box ? form.kept.words : ''), open = $derived(data.all.filter((r) => !r.closed)), closed = $derived(data.all.filter((r) => r.closed));
</script>

<!-- N65 Rights requests (F239). ⟦COPY-UNREVIEWED⟧ ⟦LEGAL-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet hidden(box: string)}<input type="hidden" name="id" value={one!.it.id} /><input type="hidden" name="box" value={box} />{/snippet}
<svelte:head><title>{one ? `Data request ${one.it.ref}` : 'Data requests'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N65" data-state={one ? (one.it.closed ? 'closed' : 'open') : 'list'}>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<h1>Data requests</h1><p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if one}
    <h1>Request {one.it.ref}</h1>
    <p><b>{KIND[one.it.kind]}.</b> It reached us on {day(one.it.came)}. {WAY[one.it.way]}.</p>
    {#if one.it.closed}<p class="box">Closed, {at(one.it.closed)}. {END[one.it.outcome!]}.</p>
    {:else}<p class="box" data-clock={state(one.it.left)}><b>{clock(one.it.left)}.</b> {one.it.left < 0 ? 'It was due by' : 'Answer by'} {day(one.it.due)}.</p>{/if}
    <p>{one.it.taken ? `${one.it.taken} has it.` : 'Nobody has it yet.'}</p>
    {#if !one.it.closed}<form method="POST" action="?id={one.it.id}&/take">{@render hidden('take')}<button class="ghost">I'll do this one</button></form>{/if}
    <h2>What to tell him</h2>
    <p>{HOW[one.it.kind]}</p>
    <p>If he can't sign in, stop and ask the lawyer. Don't take a name, a number or a story as proof.</p>
    <h2>What we did</h2>
    <ol class="rows">{#each one.steps as s (s.id)}<li data-step={s.kind}><span>{at(s.at)}, {s.by ?? 'somebody whose account is gone'}</span><b>{DID[s.kind]}{s.words ? ':' : ''}</b>{#if s.words}<p class="msg">{s.words}</p>{/if}</li>{/each}</ol>
    {#if !one.it.closed}
      <h2>Add a step</h2>
      <form method="POST" action="?id={one.it.id}&/note" class="fields">{@render hidden('note')}<label>What was done. No name, number or address: keep those in the letter itself.<textarea name="words" rows="3" required maxlength={data.words}>{kept('note')}</textarea></label><button>Add this step</button></form>
      <h2>Close it</h2>
      <form method="POST" action="?id={one.it.id}&/close" class="fields">{@render hidden('close')}<label>How it ended<select name="outcome">{#each Object.entries(END) as [k, v] (k)}<option value={k} selected={form?.kept.outcome === k}>{v}</option>{/each}</select></label><label>What we answered, and why<textarea name="words" rows="3" required maxlength={data.words}>{kept('close')}</textarea></label><button>Close it</button></form>
    {:else}
      <h2>Did he come back?</h2>
      <form method="POST" action="?id={one.it.id}&/again" class="fields">{@render hidden('again')}<label>What he said<textarea name="words" rows="2" required maxlength={data.words}>{kept('again')}</textarea></label><button class="ghost">Open it again</button></form>
    {/if}
    <a class="back" href="/admin/rights">All requests</a>
  {:else}
    <h1>Data requests</h1>
    {#if data.asked}<p class="box" role="alert">That one could not be found. These are the ones we have.</p>{/if}
    <p>For requests that reach us outside the app. In the app, a man gets his copy and deletes his data himself.</p>
    <p>We aim for {data.days} days. A lawyer still has to confirm that number.</p>
    <h2>Open</h2>
    {#if open.length}<ul class="rows">{#each open as r (r.id)}<li data-clock={state(r.left)}><a href="/admin/rights?id={r.id}">{r.ref}: {KIND[r.kind].toLowerCase()}</a><b>{clock(r.left)}</b><span>{r.taken ? `${r.taken} has it.` : 'Nobody has it yet.'}</span></li>{/each}</ul>
    {:else}<p>No open requests.</p>{/if}
    <h2 id="deletions">Deletions men asked for in the app</h2>
    {#if data.progress}{@const p = data.progress}
      {#if p.late}<p class="box" role="alert" data-late={p.late}><b>{p.late} did not happen.</b> The oldest was due {at(p.lateSince!)}. The app tries again every hour. Tell whoever runs the system today, and <a href="/admin/incidents">write it down</a>.</p>{/if}
      {#if p.left}<p class="box" role="alert" data-left={p.left}><b>Something was left behind for {p.left} of the men who were deleted.</b> It is in the health store. Tell whoever runs the system today, and <a href="/admin/incidents">write it down</a>.</p>{/if}
      <dl>
        <div data-n="waiting"><dt>Waiting. He can still come back</dt><dd>{p.waiting}</dd></div>
        <div data-n="held"><dt>Held, because he has a request for help that is still open</dt><dd>{p.held}</dd></div>
        <div data-n="soon"><dt>Due now. They go within the hour</dt><dd>{p.soon}</dd></div>
        <div data-n="gone"><dt>Deleted in the last {data.goneDays} days</dt><dd>{p.gone}</dd></div>
      </dl>
      <p>{p.gone ? `The health store was searched for what the men deleted in the last ${data.goneDays} days left there. ${p.left ? 'See above.' : 'Nothing was found.'} ` : ''}Numbers only: this page does not say who.</p>
    {:else}<p class="box" role="alert">The deletions could not be counted. Open the page again in a moment.</p>{/if}
    <h2>Write one down</h2>
    <form method="POST" action="?/open" class="fields">
      <label>What he wants<select name="kind">{#each Object.entries(KIND) as [k, v] (k)}<option value={k}>{v}</option>{/each}</select></label>
      <label>How it came<select name="way">{#each Object.entries(WAY) as [k, v] (k)}<option value={k}>{v}</option>{/each}</select></label>
      <label>The day it reached us<input type="date" name="came" required max={data.today} value={data.today} /></label>
      <button>Write it down</button>
    </form>
    <p>You get a short code. Write it on the letter or the email, so both can be found again.</p>
    {#if closed.length}<h2>Closed</h2><ul class="rows">{#each closed as r (r.id)}<li id="r-{r.id}"><a href="/admin/rights?id={r.id}">{r.ref}: {KIND[r.kind].toLowerCase()}</a><span>{END[r.outcome!]}, {at(r.closed!)}</span></li>{/each}</ul>
      {#if data.next}<a class="back" href="/admin/rights?pages={data.next}#r-{closed.at(-1)?.id}">Show older ones</a>{/if}{/if}
    {#if data.years.length}<h2>Counted by year</h2><ul class="rows">{#each data.years as y (y.year)}<li data-year={y.year}><b>{y.year}: {y.came} came in</b><span>{y.done} done, {y.refused} refused, {y.other} not proved or taken back, {y.open} open</span></li>{/each}</ul>{/if}
    <a class="back" href="/admin/contact">Messages from the contact page</a>
    <a class="back" href="/admin">Admin home</a>
  {/if}
</main>

<style>
  dl { margin: 0; } dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); } dt { min-width: 0; } dd { margin: 0; font-weight: 700; flex: none; }
  .box a { display: inline-block; padding: 12px 0; color: inherit; }
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; overflow-wrap: anywhere; }
  .rows span { font-size: 15px; }
  .rows a { min-height: 48px; display: inline-flex; align-items: center; }
  .msg { white-space: pre-wrap; margin: 0; }
  input, select, textarea { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
