<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import follow from '../../../config/follow-up.v0.json';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Plain crisis voice. Never promises when someone will answer. -->
<svelte:head><title>Messages</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="HP-05">
  <h1>Messages</h1>
  {#if data.thread}<a class="back" href="#messages">Go to my messages</a>{/if}
  <PlainNumbersBlock heading="Need help right now? Call." showCopy={false} />
  <div id="messages"></div>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert">Your messages could not be loaded. Please use a number above now, and try this page again.</p>{/if}

  {#if !data.signedIn}
    <p>Sign in to see your messages. The numbers above need no account.</p>
    {#if form?.text}<p>What you wrote:</p><p class="msg">{form.text}</p>{/if}
    <a class="back" href="/signin">Sign in</a>
  {:else if data.thread}
    <h2>Your messages with the on-call team</h2>
    <p>You {data.thread.saidYes ? 'said yes to a check-in' : 'asked for help'} on {when(data.thread.at)}. This is private between you and the on-call team. We can't say how soon someone will write, so please call a number above if you need someone now.</p>
    <!-- HP-05: only what this server knows. A claim is not a person reading. -->
    <p class="box">{data.thread.held === 'yes' ? 'An on-call professional has your request.' : data.thread.held === 'closed' ? 'Your request is closed. If you write again, it opens again.' : 'No professional has your request right now.'}</p>
    {#if data.asking}
      <!-- HP-12: a question first, and what stays -->
      <section class="fields" id="close" data-screen-code="HP-12" aria-labelledby="close-h">
        <h2 id="close-h">Close this conversation?</h2>
        <p>Nobody from MCSA can write to you here after that. The numbers stay, and so does everything written here. You can write again at any time, and it opens again.</p>
        <div class="row">
          <form method="POST" action="?/close&t={data.thread.id}#messages"><input type="hidden" name="id" value={data.thread.id} /><button>Close</button></form>
          <form method="GET" action="/care#messages"><input type="hidden" name="t" value={data.thread.id} /><button class="ghost">Keep it open</button></form>
        </div>
      </section>
    {/if}
    {#if data.messages.length}
      <ul>
        {#each data.messages as m}<li><h3>{m.role === 'member' ? 'You' : 'On-call professional'}, {when(m.at)}</h3><p class="msg">{m.text}</p></li>{/each}
      </ul>
    {:else if !data.down}<p>No messages yet. You can write first.</p>{/if}
    {#if data.doorOpen}<p class="box" data-screen-code="HP-11">{follow.doorOpen}</p>{/if}
    {#if data.thread.closed}<p class="box"><b>You closed this conversation.</b> Nobody from MCSA can write to you here. The on-call team can still see that you {data.thread.saidYes ? 'said yes to a check-in' : 'asked for help'}. To start again, write a message.</p>{/if}
    <form method="POST" action="?/send&t={data.thread.id}#messages" class="fields">
      <input type="hidden" name="id" value={data.thread.id} /><input type="hidden" name="ref" value={data.ref} />
      <label>Write a message<textarea name="text" rows="4" maxlength="2000" required>{form?.text ?? ''}</textarea></label>
      <button>Send</button>
    </form>
    <form method="GET" action="/care#messages"><input type="hidden" name="t" value={data.thread.id} /><button class="ghost">Check for a reply</button></form>
    <p>This page does not update by itself, and your phone will not tell you about a reply.</p>
    {#if !data.thread.closed && !data.asking}
      <form method="GET" action="/care#close"><input type="hidden" name="t" value={data.thread.id} /><button class="ghost" name="ask" value="1">Close this conversation</button></form>
    {/if}
    {#if data.others.length}
      <h2>Earlier</h2>
      <ul class="plain">{#each data.others as o (o.id)}<li><a class="back" href="/care?t={o.id}">Messages from {when(o.at)}</a></li>{/each}</ul>
    {/if}
  {:else if !data.down}
    <p>You have no messages here.</p>
  {/if}
  <AppLink />
</main>
