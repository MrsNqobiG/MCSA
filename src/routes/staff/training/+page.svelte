<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- N61 Moderator onboarding and training (L972). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your training</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N61" data-signed={data.signedAt ? 'yes' : 'no'}>
  <h1>{data.part ? data.part.title : 'Your training'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">Your training could not be loaded. Open this page again in a moment.</p>
  {:else if data.part}
    {#if data.part.draft}<p class="box">A draft. A clinician still checks these words.</p>{/if}
    <ul class="plain">{#each data.part.lines as l (l)}<li>{l}</li>{/each}</ul>
    <form method="POST" action="?part={data.part.id}&/part" class="fields">
      <input type="hidden" name="part" value={data.part.id} />
      <fieldset><legend>{data.part.ask}</legend>{#each data.part.answers as a, i (a)}<label class="tick"><input type="radio" name="answer" value={i} required /> {a}</label>{/each}</fieldset>
      <button>Finish this part</button>
    </form>
    <a class="back" href="/staff/training">All the parts</a>
  {:else}
    <p>{data.purpose}</p>
    <p><b>{data.goal}</b> {data.carried}</p>
    {#if data.did}<p class="box" role="status">Done: {data.did.title}. {data.did.why}</p>{/if}
    {#if data.signedAt}<p class="box" role="status">You signed on <time datetime={data.signedAt}>{WHEN.format(new Date(data.signedAt))}</time>. The queues are open to you.</p>
      {#if !data.current}<p class="box">Some words changed since then. Read the parts again and sign again when you can. Nothing is closed to you.</p>{/if}
    {:else if data.locked}<p class="box">Finish this before any live queue opens to you.</p>{/if}

    <h2>First</h2>
    <a class="back" href="/staff/notice">{data.notice ? 'Read: what is written down about you' : 'Read what is written down about you'}</a>
    <a class="back" href="/staff/choices">Your choices (only if you want to)</a>
    <a class="back" href="/staff/comfort">Make it work for you</a>

    <h2>The parts: {data.done} of {data.of} done</h2>
    <ul class="plain">{#each data.parts as p (p.id)}<li data-part={p.id}><a class="back" href="/staff/training?part={p.id}">{p.title}: {p.done ? 'done' : 'not yet'}</a></li>{/each}</ul>
    <p>{data.outside}</p>
    <a class="back" href="/staff/guide">Rules and guidance</a>
    <a class="back" href="/staff/practice">Practise on made-up reports</a>

    <h2>What you can see</h2>
    <dl>{#each data.sees as [what, may] (what)}<dt>{what}</dt><dd>{may}</dd>{/each}</dl>

    {#if !data.signedAt || !data.current}
      <h2>Sign</h2>
      {#if data.done < data.of}<p>You can sign when every part is done.</p>
      {:else}
        <form method="POST" action="?/sign" class="fields">
          <input type="hidden" name="version" value={data.version} />
          <label class="tick"><input type="checkbox" name="yes" required /> {data.words}</label>
          <p>The admins see that you signed, and when.</p>
          <button>Sign</button>
        </form>
      {/if}
    {/if}
    <a class="back" href="/staff/shift">Your shift</a>
  {/if}
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
  legend { font-weight: 700; padding: 0; margin-bottom: 8px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
  dl { margin: 0; } dt { font-weight: 700; } dd { margin: 0 0 10px; }
</style>
