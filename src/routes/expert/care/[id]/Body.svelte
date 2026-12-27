<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  // no code runs on this page, and a screen reader does not say an alert that was there from the start: the browser itself
  // moves to the one line that matters most (L942)
  const lost = $derived(form?.messages?.some((m) => m.lost) ?? false);
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Messages with him</title></svelte:head>
<HelpLink />
<main class="plain-page">
  <h1>Messages with him</h1>
  <p>He asked for help himself, so you may write first. He sees "On-call professional", never your name. His phone does not tell him about a reply: he has to open his messages.</p>
  {#if form?.message}<!-- svelte-ignore a11y_autofocus --><p class="box" role="alert" tabindex="-1" autofocus>{form.message}</p>{/if}
  {#if form?.done}<!-- svelte-ignore a11y_autofocus --><p class="box" role="status" tabindex="-1" autofocus={!lost && !form.message}>{form.done}</p>{/if}
  {#if form?.messages}
    {#if lost}<!-- svelte-ignore a11y_autofocus --><p class="box" role="alert" tabindex="-1" autofocus={!form.message}>Some words here could not be opened. The fault is on our side, and it is recorded. They may be urgent: do not wait for them.</p>{/if}<!-- ⟦CLINICIAN-UNSIGNED⟧ -->
    {#if form.messages.length}
      <ul>
        {#each form.messages as m}<li><h2>{m.role === 'member' ? 'He wrote' : 'On-call professional'}, {when(m.at)}</h2><p class={m.lost ? '' : 'msg'}>{m.text}</p></li>{/each}
      </ul>
    {:else}<p>No messages yet.</p>{/if}
  {/if}
  {#if form?.mine}
    <form method="POST" action="?/reply" class="fields">
      <input type="hidden" name="why" value={form.why} /><input type="hidden" name="ref" value={form && 'ref' in form && form.ref ? form.ref : data.ref} />
      <label>Write to him<textarea name="text" rows="4" maxlength="2000" required>{'text' in form ? form.text : ''}</textarea></label>
      <button>Send</button>
    </form>
  {/if}
  <form method="POST" action="?/read" class="fields">
    <label>Why do you need to read these messages? (logged)<input name="why" required maxlength="200" value={form?.why ?? ''} /></label>
    <button class="ghost">{form?.messages ? 'Check for new messages' : 'Read the messages'}</button>
  </form>
  <a class="back" href="/expert">Back to the queue</a>
</main>
