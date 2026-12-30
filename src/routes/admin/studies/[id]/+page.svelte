<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import { quarterName, RESEARCH, STATE } from '$lib/study-says';
  import { stateOf } from '$lib/request-says';
  import type { Words } from '$lib/server/studies';
  let { data, form } = $props();
  const s = $derived(data.s), k = $derived((form && 'kept' in form && form.kept ? form.kept : s) as Words | null), typed = $derived((form && 'typed' in form ? form.typed : undefined) as { at: string; format: string; recorded: string } | undefined), ready = $derived(!!(s?.about && s.collects && s.ethicsBy && s.ethicsRef));
  const note = $derived((form && 'note' in form ? form.note : undefined) as { quarter: string; found: string; did: string } | undefined);
  const asked = $derived(s ? Array.from({ length: data.ask.most }, (_, i) => ((form && 'asked' in form && form.asked ? form.asked : s.questions) as { ask: string; choices: string[]; at: number }[])[i] ?? { ask: '', choices: [], at: [480, 780, 1140][i] }) : []), clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const DID: Record<string, string> = { letter: 'The letter is saved. A different admin must open it and read it.', questions: 'The questions are saved. Men do not see them.', saved: 'Saved. Men do not see it.', open: 'It is open. Men can read it and join.', session: 'The session is added.', closed: 'It is closed. Nobody can join.', found: 'Saved. A different admin must show it to the men in the study.', shown: 'The men in this study can read it now.', unfound: 'It is deleted. No man sees it.' }, many = (n: number | null) => (n === null ? 'Fewer than 10 men joined.' : `About ${n} men joined.`);
</script>

{#snippet letter()}{#if data.letter}<p data-letter={data.letter.read ? 'read' : 'unread'}>Added on {FMT_DATE_TIME.format(new Date(data.letter.at))}, {data.letter.kb} kB.</p><a class="back" href="/admin/studies/{s?.id}/letter">Open the ethics letter</a>{:else}<p data-letter="none">There is no letter here.</p>{/if}{/snippet}
<!-- RS-02 One study (F270). F400: the letter. ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{s?.title ?? 'A study'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="RS-02">
  <h1>{s?.title ?? 'A study'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !s || !k}<p class="box" role="alert">This study could not be loaded. Open it again in a moment.</p>
  {:else}
    <p data-state={s.status}>{STATE[s.status]}. {s.tier === 'B' ? 'Questions over some time' : 'Interviews or group talks'}.</p>
    {#if s.status === 'draft'}
      <form method="POST" action="?/save" class="fields"><input type="hidden" name="version" value={s.version} />
        <label>Name men will see<input name="title" required maxlength={data.most.title} value={k.title} /></label>
        <label>The study in plain words<textarea name="about" rows="6" maxlength={data.most.about}>{k.about}</textarea></label>
        <label>What would be collected<textarea name="collects" rows="4" maxlength={data.most.collects}>{k.collects}</textarea></label>
        <p>At most 3 questions a day, for 7 days in a row, and never in quiet hours.</p>
        <label>The ethics committee that approved it<input name="ethicsBy" maxlength={data.most.by} value={k.ethicsBy} /></label>
        <label>Its reference<input name="ethicsRef" maxlength={data.most.ref} value={k.ethicsRef} /></label>
        <fieldset><legend>Which research questions it answers</legend>{#each Object.entries(RESEARCH) as [code, words] (code)}<label class="tick"><input type="checkbox" name="answers" value={code} checked={k.answers?.includes(code)} /> {words}</label>{/each}</fieldset>
        <button class="ghost">Save the draft</button></form>
      <h2>The ethics letter</h2>
      {@render letter()}
      <form method="POST" action="?/letter" enctype="multipart/form-data" class="fields"><label>PDF, JPG or PNG, at most 900 kB<input type="file" name="letter" required accept=".pdf,.jpg,.jpeg,.png" /></label><p>Save the draft above first: this saves only the letter. Whoever puts the letter here can’t be the one who opens the study.</p><button class="ghost">{data.letter ? 'Put a newer letter here' : 'Save the letter'}</button></form>
      {#if s.tier === 'B'}<h2>Questions in the app</h2><p>Up to {data.ask.most}, each asked once a day for 7 days on his Home page. Fixed answers only: nobody reads them as they come in, so a man must not be able to write that he is in trouble here. Leave a question empty to drop it. Save the draft above first: this saves only the questions.</p>
        <form method="POST" action="?/questions" class="fields"><input type="hidden" name="version" value={s.version} />
          {#each asked as q, i (i)}<fieldset><legend>Question {i + 1}</legend><label>What he is asked<input name="ask" maxlength={data.ask.ask} value={q.ask} /></label><label>Answers, one on each line ({data.ask.choices.min} to {data.ask.choices.max})<textarea name="choices" rows="4" maxlength={(data.ask.choice + 1) * data.ask.choices.max}>{q.choices.join('\n')}</textarea></label><label>From what time<select name="at">{#each data.ask.times as t (t)}<option value={t} selected={t === q.at}>{clock(t)}</option>{/each}</select></label></fieldset>{/each}
          <button class="ghost">Save the questions</button></form>{/if}
      <h2>Open it to men</h2>
      {#if s.mine}<p>You wrote or changed this last, so a different admin must open it.</p>
      {:else if !ready}<p>Something is still missing. Fill it in first.</p>
      {:else if !data.letter}<p>The ethics letter is not here yet.</p>
      {:else}<form method="POST" action="?/open" class="fields"><input type="hidden" name="version" value={s.version} /><p>{data.letter.read ? 'You have opened the letter that is here now.' : 'Open the letter above first. Nothing opens to men before that.'}</p><label>How did you check the ethics approval?<textarea name="how" rows="3" required maxlength={data.most.how}>{form && 'how' in form ? form.how : ''}</textarea></label><p>The words can’t change after this.</p><button>Open it to men</button></form>{/if}
      <form method="POST" action="?/drop" class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, delete this draft.</label><button class="ghost">Delete the draft</button></form>
    {:else}
      <h2>What men read</h2><p class="msg">{s.about}</p><p class="msg"><b>What would be collected:</b> {s.collects}</p>
      {#if s.questions.length}<h2>Questions in the app</h2><ul class="rows">{#each s.questions as q (q.ask)}<li><b>{q.ask}</b><span>{q.choices.join(' · ')}. From {clock(q.at)}.</span></li>{/each}</ul>
        {#if data.totals.length}<h2>What men answered</h2><p>How many different men gave each answer at least once, rounded to 5. Nothing under 10 is shown.</p><ul class="rows" data-totals>{#each data.totals as t (t.ask)}<li><b>{t.ask}</b><span>Answered by: {t.men ?? 'fewer than 10'}.</span>{#each t.choices as c (c.choice)}<span>{c.choice}: {c.men ?? 'fewer than 10'}</span>{/each}</li>{/each}</ul>
        {:else}<p>The totals show here once the study is closed.</p>{/if}{/if}
      <h2>Ethics approval</h2><p>{s.ethicsBy}. Reference: {s.ethicsRef}. How it was checked: {s.checkedHow}</p>{@render letter()}
      <h2>What it helps to answer</h2>{#if s.answers?.length}<ul>{#each s.answers as x (x)}<li>{RESEARCH[x]}</li>{/each}</ul>{:else}<p>No research question was named.</p>{/if}
      {#if s.tier === 'B'}<h2>Who joined</h2><p>{many(s.joined)} You never see who.</p>
      {:else}<h2>Sessions</h2>{#if s.sessions.length}<ul class="rows">{#each s.sessions as x (x.id)}<li><b>{FMT_DATE_TIME.format(new Date(x.at))}{x.past ? ', passed' : ''}</b><span>{x.format}. Recorded: {x.recorded}. {many(x.joined)}</span></li>{/each}</ul>{:else}<p>None yet.</p>{/if}
        {#if s.status === 'open'}<form method="POST" action="?/session" class="fields"><label>Day and time (South African time)<input type="datetime-local" name="at" required value={typed?.at ?? ''} /></label><label>How it is held<input name="format" required maxlength={data.most.format} value={typed?.format ?? ''} /></label><label>What is recorded<input name="recorded" required maxlength={data.most.recorded} value={typed?.recorded ?? ''} /></label><button class="ghost">Add the session</button></form>{/if}{/if}
      <h2>What it found</h2><p>For the men in this study, once a quarter. Never a number about fewer than 10 men.</p>
      {#if data.findings.length}<ul class="rows">{#each data.findings as f (f.id)}<li data-finding={f.shown ? 'shown' : 'waiting'}><b>{quarterName(f.quarter)}</b><span class="msg">{f.found}</span><span class="msg"><b>What changed:</b> {f.did}</span><span>{f.shown ? 'The men in this study can read it.' : f.mine ? 'You wrote this, so a different admin must show it.' : 'No man sees it yet.'}</span>
        {#if !f.shown && !f.mine}<form method="POST" action="?/show" class="fields"><input type="hidden" name="id" value={f.id} /><label class="tick"><input type="checkbox" name="sure" value="yes" required /> I checked: no number here is about fewer than 10 men.</label><button>Show it to them</button></form>{/if}
        <form method="POST" action="?/dropFound" class="fields"><input type="hidden" name="id" value={f.id} /><button class="ghost" aria-label="Delete what was found, {quarterName(f.quarter)}">Delete</button></form></li>{/each}</ul>{:else}<p>None yet.</p>{/if}
      <form method="POST" action="?/found" class="fields"><label>Which quarter<select name="quarter">{#each data.quarters as q (q)}<option value={q} selected={note?.quarter === q}>{quarterName(q)}</option>{/each}</select></label><label>What men told us<textarea name="found" rows="4" required maxlength={data.most.words}>{note?.found ?? ''}</textarea></label><label>What changed because of it<textarea name="did" rows="4" required maxlength={data.most.words}>{note?.did ?? ''}</textarea></label><button class="ghost">Save what was found</button></form>
      <h2>Research requests</h2><p>A researcher sends code and gets back only a checked table. Made-up data only.</p>
      {#if form && 'link' in form && form.link}<div class="box" role="status"><p>Send this link to the researcher. It is shown once, and takes code for 30 days.</p><p class="msg" data-link>{form.link}</p></div>{/if}
      {#if data.requests.length}<ul class="rows">{#each data.requests as r (r.id)}<li data-request={r.state}><a class="back" href="/admin/studies/request/{r.id}">{r.team}</a><span>{stateOf(r)}.</span></li>{/each}</ul>{:else}<p>None yet.</p>{/if}
      {#if s.status === 'open'}<form method="POST" action="?/link" class="fields"><label>Which team is it for?<input name="team" required maxlength="80" value={form && 'team' in form ? form.team : ''} /></label><button class="ghost">Make a link</button></form>{/if}
      {#if s.status === 'open'}<h2>Close it</h2><form method="POST" action="?/close" class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, close it. It can’t be opened again.</label><button class="ghost">Close the study</button></form>{/if}
    {/if}
  {/if}
  <a class="back" href="/admin/studies">Studies</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; gap: 4px; }
  input:not([type='checkbox'], [type='hidden']), textarea { width: 100%; box-sizing: border-box; } input[type='file'] { padding: 11px 12px; } textarea { padding: 10px 12px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; } .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
