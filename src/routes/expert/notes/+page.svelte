<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { NOTE_STATE } from '$lib/note-words';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
  const signed = $derived(data.sessions.filter((s) => s.state === 'signed')), left = $derived(data.total - (data.page + 1) * data.size);
</script>

<!-- F352: PR-26 Session notes (the list), PR-28 the copy for his own records, PR-29 and PR-30 who asked. ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>Session notes</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-26">
  <h1>Session notes</h1>
  <p>Only you can open the notes you write, and the man when he asks for them. Each time you open one is written down where he can see it.</p>
  {#if data.down}<p class="box" role="alert">Your notes could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Men who asked for something</h2>
    {#if data.asks.length}<ul class="plain">{#each data.asks as a (a.id)}<li><a class="back" href="/expert/notes/asked/{a.id}">{a.handle} {a.kind === 'copy' ? 'asked for his notes' : 'says a note is wrong'}, {WHEN.format(a.askedAt)}</a></li>{/each}</ul>
    {:else}<p>Nobody is waiting for an answer.</p>{/if}

    <h2>Your sessions</h2>
    {#if data.sessions.length}
      <ul class="plain">{#each data.sessions as s (s.id)}<li><a class="back" href="/expert/notes/{s.id}">{s.handle}, {WHEN.format(s.at)}</a><p>{NOTE_STATE[s.state]}</p></li>{/each}</ul>
      {#if left > 0}<a class="back" href="/expert/notes?page={data.page + 1}">Older sessions ({left} more)</a>{/if}
      {#if data.page > 0}<a class="back" href="/expert/notes?page={data.page - 1}">Newer sessions</a>{/if}
    {:else}<p>{data.page ? 'No older sessions.' : 'A session shows here once it has started.'}</p>{/if}

    {#if signed.length}
      <h2>Take a copy for your own practice records</h2>
      <form method="POST" action="/expert/notes/copy" class="fields">
        <p>Pick signed notes. The file holds health information: once it is on this device, keeping it safe is up to you. It is written down that you took it.</p>
        {#each signed as s (s.id)}<label class="tick"><input type="checkbox" name="note" value={s.id} /> {s.handle}, {WHEN.format(s.at)}</label>{/each}
        <fieldset><legend>Kind of file</legend>
          <label class="tick"><input type="radio" name="kind" value="text" checked /> Text, to read or print</label>
          <label class="tick"><input type="radio" name="kind" value="data" /> Data (JSON), for a practice system</label></fieldset>
        <button class="ghost">Get the file</button>
      </form>
    {/if}
  {/if}
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  .plain-page ul.plain { gap: 0; }
  .plain-page ul.plain li { border-top: 1px solid var(--line); padding: 8px 0 12px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
