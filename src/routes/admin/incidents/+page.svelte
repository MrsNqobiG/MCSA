<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), who = (h: string | null) => h ?? 'somebody whose account is gone';
  const DID = { opened: 'Opened', note: 'Step', lead: 'Leads now', ops: 'Mends now', data_maybe: "Men's data may be touched", data_no: "Men's data is not touched", closed: 'Closed. What stops it now', reopened: 'Opened again', breach_facts: 'Wrote down what was touched', breach_yes: 'Decided: this was a breach', breach_no: 'Decided: this was not a breach', regulator_told: 'The Regulator was told', men_told: 'The men were told', breach_delay: 'Why somebody is not told yet' };
  const kept = (box: string) => (form?.box === box ? form.kept : '');
  const one = $derived(data.one);
</script>

<!-- N63 Incident record (F237). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet hidden(box: string)}<input type="hidden" name="id" value={one!.it.id} /><input type="hidden" name="box" value={box} />{/snippet}
<svelte:head><title>{one ? one.it.title : 'When something goes wrong'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N63" data-state={one ? (one.it.closed ? 'closed' : 'open') : 'list'}>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<h1>When something goes wrong</h1><p class="box" role="alert">This page could not be loaded. Open it again in a moment, and write your steps on paper until then.</p>
  {:else if one}
    <h1>{one.it.title}</h1>
    <p><b>{one.it.closed ? `Closed, ${at(one.it.closed)}` : 'Open'}.</b> It went wrong around {at(one.it.started)}. Opened by {who(one.it.by)}, {at(one.it.opened)}.</p>
    <dl class="who"><div><dt>Leads and speaks for us</dt><dd data-lead>{one.it.lead ?? 'Nobody'}</dd></div><div><dt>Mends it</dt><dd data-ops>{one.it.ops ?? 'Nobody yet'}</dd></div>
      <div><dt>Men's data touched</dt><dd data-touched={one.it.data}>{{ unknown: 'Not known yet', maybe: 'Maybe', no: 'No' }[one.it.data]}</dd></div></dl>
    {#if one.it.data === 'maybe'}<p class="box">The law sets rules for telling the Information Regulator and the men. Phone our lawyer now: our own steps for it are a draft that no lawyer has checked, and this app sends nothing.</p><a class="back" href="/admin/incidents/breach?id={one.it.id}">Was it a breach?</a>{/if}

    <h2>What happened when</h2>
    <ol class="rows">{#each one.steps as s (s.id)}<li data-step={s.kind}><span>{at(s.at)}, {who(s.by)}</span><b>{DID[s.kind]}{s.words ? ':' : ''}</b>{#if s.words}<p class="msg">{s.words}</p>{/if}</li>{/each}</ol>

    {#if !one.it.closed}
      <h2>Add a step</h2>
      <form method="POST" action="?id={one.it.id}&/note" class="fields">{@render hidden('note')}<label>What was done or found. No names of men, and nothing they wrote.<textarea name="words" rows="3" required maxlength={data.words}>{kept('note')}</textarea></label><button>Add this step</button></form>
      <h2>Is men's data touched?</h2>
      <div class="row">
        {#if one.it.data !== 'maybe'}<form method="POST" action="?id={one.it.id}&/data">{@render hidden('data')}<input type="hidden" name="data" value="maybe" /><button class="ghost">Yes, or maybe</button></form>{/if}
        {#if one.it.data !== 'no'}<form method="POST" action="?id={one.it.id}&/data">{@render hidden('data')}<input type="hidden" name="data" value="no" /><button class="ghost">No</button></form>{/if}
      </div>
      <h2>Who does what</h2>
      <form method="POST" action="?id={one.it.id}&/role" class="fields">{@render hidden('role')}<label>What<select name="role"><option value="lead">Leads and speaks for us</option><option value="ops">Mends it</option></select></label><label>Who<select name="who">{#each data.admins as a (a)}<option value={a}>{a}</option>{/each}</select></label><button class="ghost">Give it to them</button></form>
      <h2>Close it</h2>
      <form method="POST" action="?id={one.it.id}&/close" class="fields">{@render hidden('close')}<label>What now stops it from happening again? Name the test, the check or the rule. If nothing can, say why.<textarea name="words" rows="3" required maxlength={data.words}>{kept('close')}</textarea></label><button>Close it</button></form>
    {:else}
      <h2>Did it come back?</h2>
      <form method="POST" action="?id={one.it.id}&/again" class="fields">{@render hidden('again')}<label>What happened<textarea name="words" rows="2" required maxlength={data.words}>{kept('again')}</textarea></label><button class="ghost">Open it again</button></form>
    {/if}
    <a class="back" href="/admin/incidents">All of them</a>
  {:else}
    <h1>When something goes wrong</h1>
    {#if data.asked}<p class="box" role="alert">That one could not be found. These are the ones we have.</p>{/if}
    <p>Open one as soon as you see it. You can fill in the rest later.</p>
    <form method="POST" action="?/open" class="fields">
      <label>What is wrong, in a few words. No names of men.<input name="title" required maxlength={data.title} value={kept('title')} /></label>
      <label>Since when, as far as you know<input type="datetime-local" name="started" required value={data.now} max={data.now} /></label>
      <button>Open it</button>
    </form>
    <h2>All of them</h2>
    {#if data.all.length}<ul class="rows">{#each data.all as i (i.id)}<li id="i-{i.id}"><a href="/admin/incidents?id={i.id}">{i.title}</a><span>{i.closed ? `Closed, ${at(i.closed)}` : `Open since ${at(i.opened)}. ${i.lead ?? 'Nobody'} leads.`}</span></li>{/each}</ul>
      {#if data.next}<a class="back" href="/admin/incidents?pages={data.next}#i-{data.all.at(-1)?.id}">Show older ones</a>{/if}
    {:else}<p>None yet.</p>{/if}
  {/if}
  <a class="back" href="/admin/health">System health</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 6px; overflow-wrap: anywhere; }
  .rows a { min-height: 48px; display: flex; align-items: center; color: var(--ink); font-weight: 700; }
  .rows span { font-size: 14px; }
  .who { margin: 0; }
  .who div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  dd { margin: 0; font-weight: 700; text-align: right; overflow-wrap: anywhere; min-width: 0; }
  input, select, textarea { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
