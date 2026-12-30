<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY, WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const can = $derived(data.men.filter((m) => m.state === 'can')), other = $derived(data.men.filter((m) => m.state !== 'can'));
  const STATE = { can: '', asked: 'Asked. He has not answered.', stopped: 'He does not want to be asked.', wait: '' };
</script>

<!-- PR-48 Ask for journal entries, and the list for PR-49 (F361). ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Journal entries</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-48">
  <h1>Journal entries</h1>
  <p>A man's journal is on his phone. You can't open it. You can ask, and he picks what to send, or says no.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.asked}<p class="box" role="status">Asked. He decides.</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <h2>What men sent you</h2>
    {#if data.copies.length}<ul class="plain">{#each data.copies as c (c.id)}<li><a class="back" href="/expert/journal/{c.id}">{c.handle}, {WHEN.format(c.at)}</a><p>{c.entries === 1 ? 'One entry' : `${c.entries} entries`}</p></li>{/each}</ul>
    {:else}<p>Nothing.</p>{/if}
    <h2>Ask a man</h2>
    {#if can.length}
      <form method="POST" class="fields">
        <label>Who<select name="man" required><option value="">Pick a man in your care</option>{#each can as m (m.man)}<option value={m.man} selected={form?.man === m.man}>{m.handle}</option>{/each}</select></label>
        <label for="why">What for</label>
        <p id="hint">{data.hint}</p>
        <textarea id="why" name="why" rows="3" required maxlength={data.most} aria-describedby="hint">{form?.why ?? ''}</textarea>
        <p>He is told that you may need to act if an entry shows serious danger. You can ask a man once in {data.days} days.</p>
        <button>Ask him</button>
      </form>
    {:else}<p>{other.length ? 'There is nobody you can ask now.' : 'Nobody is in your care now. A man shows here once you confirm a session with him.'}</p>{/if}
    {#if other.length}
      <h2>Not now</h2>
      <ul class="plain">{#each other as m (m.man)}<li><h3>{m.handle}</h3><p>{m.state === 'wait' ? `${m.saidNo ? 'He said no, and that is fine.' : 'He answered.'} You can ask again from ${m.from ? FMT_DAY.format(m.from) : 'later'}.` : STATE[m.state]}</p></li>{/each}</ul>
    {/if}
  {/if}
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  .plain-page ul.plain { gap: 0; }
  .plain-page ul.plain li { border-top: 1px solid var(--line); padding: 8px 0 12px; }
</style>
