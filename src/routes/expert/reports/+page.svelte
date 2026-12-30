<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const when = (at: string) => WHEN.format(new Date(at));
  const LINE = { waiting: 'The team waits for your side.', given: 'The team has your side. A person decides.', closed: 'The team has finished with this.' };
</script>

<!-- PR-54 A report about you (F218). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ (what he is told, and that he answers once). Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Reports about you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-54">
  <h1>Reports about you</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'sent' in form && form.sent}<p class="box" role="status">Sent. The team has your side.</p>{/if}
  {#if !data.sides}<p class="box" role="alert">This could not be loaded. Open this page again in a moment.</p>
  {:else if !data.sides.length}
    <p>The team has not asked you about anything.</p>
    <p>If somebody reports something you did, and the team needs to hear from you, it shows here and you get a notice.</p>
  {:else}
    <p>Nothing about your work here changes by itself because of a report. A person looks at it. If something does change, you are told that separately, with the reason, and you can ask for a second look.</p>
    <p>Your verified mark stays up while a report is open.</p>
    <p>You are never told who reported it. Please don't try to find out, and don't ask a man about it.</p>
    {#each data.sides as s (s.id)}
      <section class="box" data-side={s.state}>
        <h2>What was reported</h2>
        <p class="words">{s.what}</p>
        <p class="by">The team asked you on <time datetime={s.askedAt}>{when(s.askedAt)}</time></p>
        <p><b>{LINE[s.state]}</b></p>
        {#if s.changed}<p>They changed something of yours. You can read what and why, and ask somebody else to look again, under <a href="/messages/notices">notices from the team</a>.</p>
        {:else if s.changed === false}<p>Closing it changed nothing of yours.</p>{/if}
        {#if s.answer}<h2>What you said</h2><p class="words">{s.answer}</p><p class="by"><time datetime={s.answeredAt}>{when(s.answeredAt ?? s.askedAt)}</time></p>
        {:else if s.state === 'waiting'}
          <form method="POST" class="fields">
            <input type="hidden" name="id" value={s.id} />
            <label>Your side<textarea name="words" rows="7" required maxlength={data.most}>{form && 'id' in form && form.id === s.id ? form.words : ''}</textarea></label>
            <p>At most {data.most} letters. You can send this once. Leave out what a man told you in a session, and any man's name.</p>
            <button>Send my side</button>
          </form>
        {:else}<p>You did not send your side on this one.</p>{/if}
      </section>
    {/each}
  {/if}
  <a class="back" href="/settings/contact">Write to the team about something else</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 8px; }
  h2 { font-size: 17px; }
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .by { font-size: 14px; color: var(--muted); }
  textarea { padding: 10px 12px; }
</style>
