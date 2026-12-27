<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  const FROM = { brother: 'A brother', grootman: 'A grootman', crew: 'A man in his crew', staff: 'A reviewer on our team' };
</script>

<!-- PR-11, PR-12 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Never who sent it. The status shows only what the server knows. -->
<svelte:head><title>A worry you hold</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-11">
  <h1>{form?.about ? `Someone is worried about ${form.about}` : 'A worry you hold'}</h1>
  <p>It came in {when(data.since)}. It is yours until {when(data.until)}.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.reports}
    {#if !form.about}<p class="box">His account no longer exists.</p>{/if}
    <ul>
      {#each form.reports as r}<li><h2>{FROM[r.from]}, {when(r.at)}</h2><p class="msg">{r.note ?? 'He wrote nothing.'}</p></li>{/each}
    </ul>
    <p>You are not shown who sent it. Never tell him that someone did.</p>
  {:else if data.unread}<p><b>There is something here you have not read.</b></p>{/if}
  <form method="POST" action="?/read" class="fields">
    <label>Why do you need to read this? (logged)<input name="why" required maxlength="200" value={form?.why ?? ''} /></label>
    <button class={form?.reports ? 'ghost' : ''}>{form?.reports ? 'Check for anything new' : 'Read who it is about'}</button>
  </form>

  <section class="fields" data-screen-code="PR-12" aria-labelledby="ask-h">
    <h2 id="ask-h">Ask him first</h2>
    <p>The only thing he is asked: <q>{data.question}</q></p>
    {#if !data.askOn}
      <p class="box">Switched off until a clinician and a lawyer have signed it. You cannot reach him from here yet.</p>
    {:else if !data.ask}
      <p>He can say yes or not now. He is not told that anyone was worried. He is asked once.</p>
      <form method="POST" action="?/ask"><button>Send the question</button></form>
    {:else}
      <ol>
        <li>Sent {when(data.ask.sentAt)}</li>
        <li>{data.ask.seenAt ? `He opened it ${when(data.ask.seenAt)}` : 'He has not opened it'}</li>
        <li>{data.ask.answer === 'yes' ? 'He said yes' : data.ask.answer === 'no' ? 'He said not now. Do not write to him. He may still change his mind.' : 'No answer yet. Do not write to him without his yes.'}</li>
      </ol>
      {#if data.ask.ticketId}<a class="back" href="/expert/care/{data.ask.ticketId}">Open the messages with him</a>{/if}
    {/if}
  </section>

  <h2>Nothing more is needed</h2>
  <form method="POST" action="?/close" class="fields">
    <label>Why? (kept with the worry)<textarea name="reason" rows="3" maxlength="1000" required>{form?.reason ?? ''}</textarea></label>
    <button class="ghost">Record: no action</button>
  </form>
  <h2>You can't take this one</h2>
  <p>Put it back if you know him, or your shift is ending.</p>
  <form method="POST" action="?/putBack"><button class="ghost">Put it back</button></form>
  <a class="back" href="/expert/worries">Back to the list</a>
</main>
