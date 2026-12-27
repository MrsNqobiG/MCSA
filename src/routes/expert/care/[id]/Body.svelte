<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>{data.deleted ? 'Messages in this request' : 'Messages with him'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-13">
  {#if data.deleted}
    <h1>Messages in this request</h1>
    <p>He deleted his account. His request stayed with the team without his name. You can read what was written. No message can reach him here, so there is nothing to write.</p>
  {:else}
  <h1>Messages with {form && 'handle' in form && form.handle ? form.handle : 'him'}</h1>
  <p>{data.saidYes ? 'He said yes to a check-in' : 'He asked for help himself'}, so you may write first. He sees "On-call professional", never your name. His phone does not tell him about a reply: he has to open his messages.</p>
  {/if}
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if form?.messages}
    {#if form.messages.length}
      <ul>
        {#each form.messages as m}<li><h2>{m.role === 'member' ? 'He wrote' : 'On-call professional'}, {when(m.at)}</h2><p class="msg">{m.text}</p></li>{/each}
      </ul>
    {:else}<p>No messages yet.</p>{/if}
  {/if}
  {#if !data.deleted && form?.mine && 'why' in form && form.why}
    <form method="POST" action="?/reply" class="fields">
      <input type="hidden" name="why" value={form.why} /><input type="hidden" name="ref" value={data.ref} />
      <label>Write to him<textarea name="text" rows="4" maxlength="2000" required>{'text' in form && form.text ? form.text : form.messages?.some((m) => m.role === 'expert') ? '' : (data.suggest ?? '')}</textarea></label>
      <button>Send</button>
    </form>
  {/if}
  <form method="POST" action="?/read" class="fields">
    <label>Why do you need to read these messages? (logged)<input name="why" required maxlength="200" value={form?.why ?? ''} /></label>
    <button class="ghost">{form?.messages ? 'Check for new messages' : 'Read the messages'}</button>
  </form>
  {#if data.quiet?.ours}
    <section class="fields" data-screen-code="PR-16" aria-labelledby="quiet-h">
      <h2 id="quiet-h">If he has gone quiet</h2>
      <p>{data.quiet.his ? `He last wrote ${when(data.quiet.his)}.` : 'He has not written yet.'} You last wrote {when(data.quiet.ours)}.</p>
      {#if data.quiet.can}
        <p>One gentle message, always the same words: <q>{data.gentle}</q></p>
        <form method="POST" action="?/gentle"><button class="ghost">Send one gentle message</button></form>
      {:else if data.quiet.sent}<p class="box">The gentle message went {when(data.quiet.sent)}. Don't send another: the conversation stays open, and he can write when he is ready.</p>
      {:else if data.quiet.why === 'off'}<p class="box">The gentle message is switched off until the clinical lead sets the time.{#if !data.leadNamed}{' '}No clinical lead is named yet.{/if}</p>{/if}
    </section>
  {/if}
  {#if !data.deleted}<details><summary class="back">Numbers you can give him</summary><PlainNumbersBlock heading="Numbers" showCopy={false} /></details>{/if}
  <a class="back" href="/expert/ticket/{data.id}">{data.deleted ? 'The' : 'His'} request: renew, hand over, close</a>
  <a class="back" href="/expert">Back to the queue</a>
</main>
