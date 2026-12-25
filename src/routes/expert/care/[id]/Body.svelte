<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Messages with him</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-13">
  <h1>Messages with {form && 'handle' in form && form.handle ? form.handle : 'him'}</h1>
  <p>{data.saidYes ? 'He said yes to a check-in' : 'He asked for help himself'}, so you may write first. He sees "On-call professional", never your name. His phone does not tell him about a reply: he has to open his messages.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if form?.messages}
    {#if form.messages.length}
      <ul>
        {#each form.messages as m}<li><h2>{m.role === 'member' ? 'He wrote' : 'On-call professional'}, {when(m.at)}</h2><p class="msg">{m.text}</p></li>{/each}
      </ul>
    {:else}<p>No messages yet.</p>{/if}
  {/if}
  {#if form?.mine}
    <form method="POST" action="?/reply" class="fields">
      <input type="hidden" name="why" value={form.why} /><input type="hidden" name="ref" value={data.ref} />
      <label>Write to him<textarea name="text" rows="4" maxlength="2000" required>{'text' in form ? form.text : ''}</textarea></label>
      <button>Send</button>
    </form>
  {/if}
  <form method="POST" action="?/read" class="fields">
    <label>Why do you need to read these messages? (logged)<input name="why" required maxlength="200" value={form?.why ?? ''} /></label>
    <button class="ghost">{form?.messages ? 'Check for new messages' : 'Read the messages'}</button>
  </form>
  <details><summary class="back">Numbers you can give him</summary><PlainNumbersBlock heading="Numbers" showCopy={false} /></details>
  <a class="back" href="/expert/ticket/{data.id}">His request: renew, hand over, close</a>
  <a class="back" href="/expert">Back to the queue</a>
</main>
