<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), DID = { kept: 'kept it up', removed: 'took it down' }, WOULD = { kept: 'keep it up', removed: 'take it down' };
  const said = $derived(form && 'said' in form ? form.said : null), kept = $derived(form && 'would' in form ? form : null);
</script>

<!-- N57 QA second review (F228). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Would you decide the same?</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N57">
  <h1>Would you decide the same?</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if said}
    <p class="box" role="status">Saved. {said.same ? `The first moderator ${DID[said.was]} too.` : `The first moderator ${DID[said.was]}.`}</p>
    <p>{said.note ? `The note with that decision: ${said.note}` : 'There is no note with that decision.'}</p>
    <p>Nothing changes for the man. The first moderator reads what you wrote, without your name.{said.same ? '' : ' If you think a man was treated wrongly, tell an admin today.'}</p>
    <a class="back" href="/staff/look-again?read">Read another one</a>
  {:else if data.reading}
    {#if data.enough}<p>That is enough for this week. Thank you.</p>
    {:else if !data.one}<p>There is nothing to read again right now.</p>
    {:else}
      <p>Somebody on the team decided about this {data.one.reply ? 'reply' : 'post'}. You are told what they did after you answer.</p>
      <h2>The {data.one.reply ? 'reply' : 'post'}, as it was then</h2>
      <p class="box words">{data.one.body}</p>
      <p>{data.one.said ? `The man who reported it wrote: ${data.one.said}` : 'The man who reported it gave no reason.'}</p>
      <h2>{data.one.room}: its rules</h2>
      {#if data.one.rules.length}<ul>{#each data.one.rules as r, i (i)}<li>{r}</li>{/each}</ul>{:else}<p>No rules of its own. The house rules hold.</p>{/if}
      <form method="POST" action="/staff/look-again?read" class="fields">
        <input type="hidden" name="id" value={data.one.id} />
        <fieldset><legend>What would you do?</legend>
          <label class="pick"><input type="radio" name="would" value="kept" required checked={kept?.would === 'kept'} />Keep it up</label>
          <label class="pick"><input type="radio" name="would" value="removed" checked={kept?.would === 'removed'} />Take it down</label></fieldset>
        <label>Why (the first moderator reads this)<textarea name="reason" rows="3" required maxlength={data.most}>{kept?.reason ?? ''}</textarea></label>
        <button>Save my answer</button>
      </form>
    {/if}
    <a class="back" href="/staff/look-again">Stop here</a>
  {:else}
    <p>Read a post that somebody else on the team decided about, and say what you would do. It is only for learning. Nothing changes for the man, and nobody gets a score.</p>
    <a class="back" href="/staff/look-again?read">Read one</a>
    <h2 id="mine">About your own decisions</h2>
    {#if data.mine.length}<p>Only you see these.</p><ul class="rows" aria-labelledby="mine">{#each data.mine as m, i (i)}<li data-same={m.same}>
      <h3>You {DID[m.was]}, {at(m.decidedAt)}</h3>
      <p>{m.note ? `Your note: ${m.note}` : 'You wrote no note.'}</p>
      <p>{m.same ? 'Somebody else would do the same.' : `Somebody else would ${WOULD[m.would]}.`} Why: {m.reason}</p></li>{/each}</ul>
    {:else}<p>Nobody has looked at one of yours yet.</p>{/if}
    {#if data.team}<p>The whole team: the same answer {data.team.same} times out of {data.team.of}.</p>{/if}
  {/if}
  <a class="back" href="/staff/shift">Your shift</a>
</main>

<style>
  .words { white-space: pre-wrap; }
  .plain-page { overflow-wrap: anywhere; }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  .fields > label, textarea { display: block; width: 100%; box-sizing: border-box; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { padding: 0; font-weight: 700; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .pick input { width: 24px; height: 24px; flex: none; }
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 14px 0; gap: 4px; }
</style>
