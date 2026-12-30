<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), f = $derived(data.f), k = $derived((form?.kept ?? null) as Record<string, string> | null), known = $derived(k?.box === 'facts' ? k : null);
  const PACK: Record<string, string> = { audit_chain_broken: 'The log was changed, or a line is missing', decrypt_volume: 'More private words were opened than usual', containment: 'Something was shut off' };
  const long = (h: number) => (h < 1 ? 'less than an hour' : h < 48 ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${Math.floor(h / 24)} days`);
  const open = $derived(!!f && !f.closed && f.touched === 'maybe');
</script>

<!-- N64 Breach flow (F240). ⟦COPY-UNREVIEWED⟧ ⟦LEGAL-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet hidden(box: string)}<input type="hidden" name="id" value={data.id} /><input type="hidden" name="box" value={box} />{/snippet}
<svelte:head><title>Was it a breach?</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N64" data-decision={f?.decision ?? 'none'}>
  <h1>Was it a breach?</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment, and write your steps on paper until then.</p>
  {:else if !f}<p>Open an incident first, and say there that men's data may be touched.</p><a class="back" href="/admin/incidents">All incidents</a>
  {:else}
    <p><b>{f.title}</b></p>
    <p class="box" data-hours={data.hours}>We have known for <b>{long(data.hours)}</b>, since {at(f.found)}. If it was a breach, the Regulator and the men must be told as soon as reasonably possible.</p>
    <p>This app sends nothing. You decide, and you tell them. These steps are a draft: phone our lawyer before you send anything. The help pages stay open, whatever else you shut.</p>
    {#if !open}<p class="box">{f.closed ? 'This incident is closed.' : "This incident does not say that men's data may be touched."} Nothing can be changed here.</p>{/if}

    <h2>What the monitor put aside</h2>
    {#if data.packs === null}<p role="alert">The monitor did not answer. Try again in a moment.</p>
    {:else if data.packs.length}<ul class="rows">{#each data.packs as p (p.what)}<li><b>{PACK[p.what] ?? 'Something else'}</b><span>Since {at(p.since)}. {p.alerts} {p.alerts === 1 ? 'alert' : 'alerts'} in the day before.{p.rows.length ? ` Line ${p.rows.join(', ')} of the log.` : ''}</span></li>{/each}</ul><p>Look if any of it belongs to this incident.</p>
    {:else}<p>Nothing. That does not prove that nothing was touched.</p>{/if}

    <h2>1. What was touched</h2>
    {#if open}
      <form method="POST" action="?id={data.id}&/facts" class="fields">{@render hidden('facts')}
        <label>What happened, in words a man can read<textarea name="happened" rows="3" required maxlength={data.words}>{known?.happened ?? f.facts?.happened ?? ''}</textarea></label>
        <fieldset><legend>What it may touch</legend>{#each Object.entries(data.stores) as [s, name] (s)}<label class="tick"><input type="checkbox" name="stores" value={s} checked={known ? known.stores.split(' ').includes(s) : (f.facts?.stores as string[] | undefined)?.includes(s)} /> {name}</label>{/each}</fieldset>
        <label>How many men, as far as you know. A number, not names.<input name="men" maxlength="60" value={known?.men ?? f.facts?.men ?? ''} /></label>
        <label>What we did about it<textarea name="done" rows="3" required maxlength={data.words}>{known?.done ?? f.facts?.done ?? ''}</textarea></label>
        <label>What a man can do now<textarea name="todo" rows="3" required maxlength={data.words}>{known?.todo ?? f.facts?.todo ?? ''}</textarea></label>
        <button>Save what was touched</button>
      </form>
    {:else if f.facts}<p class="msg">{f.facts.happened}</p>{:else}<p>Nothing was written down.</p>{/if}

    {#if f.facts}
      <h2>2. Breach or not</h2>
      {#if f.decision}<p class="box">{f.decision === 'breach' ? 'This was a breach.' : 'This was not a breach.'} {f.by ?? 'Somebody whose account is gone'} decided, {at(f.decidedAt!)}. Why: {f.why}</p>{/if}
      {#if open && !f.regulatorAt && !f.menAt}
        <p>The question: did somebody see or take men's data who may not have it?</p>
        <form method="POST" action="?id={data.id}&/decide" class="fields">{@render hidden('decide')}
          <label>Your decision<select name="say"><option value="breach" selected={k?.say === 'breach'}>Yes, it was a breach</option><option value="no_breach" selected={k?.say === 'no_breach'}>No, it was not</option></select></label>
          <label>Why<textarea name="words" rows="3" required maxlength={data.words}>{k?.box === 'decide' ? k.words : ''}</textarea></label><button>{f.decision ? 'Change the decision' : 'Write down the decision'}</button>
        </form>
      {/if}
    {/if}

    {#if f.decision === 'breach'}
      <h2>3. Tell them</h2>
      <p>Two drafts to copy, made from what you typed. No lawyer and no clinician has read these words yet.</p>
      <label>For the Information Regulator, on their eServices site<textarea readonly rows="9">{data.drafts?.regulator}</textarea></label>
      <label>For the men. An alert that points to it says nothing private.<textarea readonly rows="12">{data.drafts?.men}</textarea></label>
      <ul class="rows">
        {#each [['regulator', 'The Regulator', f.regulatorAt], ['men', 'The men', f.menAt]] as const as [who, name, when] (who)}
          <li data-told={who}><b>{name}: {when ? `told, ${at(when)}` : 'not told yet'}</b>{#if !when && open}<form method="POST" action="?id={data.id}&/told" class="fields">{@render hidden(who)}<input type="hidden" name="who" value={who} /><label>When you told them<input type="datetime-local" name="at" required max={data.now} value={data.now} /></label><button class="ghost">{who === 'men' ? 'I told the men' : 'I told the Regulator'}</button></form>
          {:else if when && open}<details><summary>Put this time right</summary><form method="POST" action="?id={data.id}&/told" class="fields">{@render hidden(who)}<input type="hidden" name="who" value={who} /><label>When you told {who === 'men' ? 'the men' : 'the Regulator'}<input type="datetime-local" name="at" required max={data.now} /></label><p>The time there now stays on the incident's steps.</p><button class="ghost">Save the right time</button></form></details>{/if}</li>
        {/each}
      </ul>
      {#if f.delay}<p class="box">Why somebody is not told yet: {f.delay}</p>{/if}
      {#if open && !(f.regulatorAt && f.menAt)}<form method="POST" action="?id={data.id}&/delay" class="fields">{@render hidden('delay')}<label>Not telling somebody yet? Say why.<textarea name="words" rows="2" required maxlength={data.words}>{k?.box === 'delay' ? k.words : ''}</textarea></label><button class="ghost">Save the reason</button></form>{/if}
    {/if}
    <a class="back" href="/admin/incidents?id={data.id}">Back to the incident</a>
  {/if}
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 8px; overflow-wrap: anywhere; }
  .rows span { font-size: 15px; }
  .msg { white-space: pre-wrap; }
  input:not([type='checkbox']), select, textarea { width: 100%; max-width: 100%; box-sizing: border-box; }
  fieldset { border: 0; padding: 0; margin: 0; }
  .tick { display: flex; flex-direction: row; gap: 12px; align-items: center; min-height: 48px; }
  .tick input { width: 24px; height: 24px; flex: none; }
</style>
