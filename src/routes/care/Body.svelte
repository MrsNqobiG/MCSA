<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Plain crisis voice. Never promises when someone will answer. -->
<svelte:head><title>Messages</title><script src="/care.js" defer></script></svelte:head>
<HelpLink />
<main class="plain-page">
  <h1>Messages</h1>
  {#if data.thread}<a class="back" href="#messages">Go to my messages</a>{/if}
  <div id="numbers"></div>
  <PlainNumbersBlock heading="Need help right now? Call." showCopy={false} />
  <!-- F333: what static/care.js says while a press is on its way, and when no answer came. Never "not sent": the phone can't know that. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
  <div hidden>
    <p data-say="sending">Sending…</p>
    <p data-say="asking">One moment…</p>
    <p data-say="slow">No answer yet. We are still trying. If you need someone now, please call a number above.</p>
    <p data-say="send-unknown">No answer from MCSA. We can't tell if your message got through. It is still in the box. If you press Send again, the same words are not sent twice. If you need someone now, please call a number above.</p>
    <p data-say="close-unknown">No answer from MCSA. We can't tell if the messages were stopped. You can press it again. If you need someone now, please call a number above.</p>
    <p data-say="check-unknown">No answer from MCSA, so we can't tell if there is a reply. If you need someone now, please call a number above.</p>
    <p data-say="other">Nothing was sent or changed. This conversation does not belong to the man who is signed in on this phone now. If you need someone now, please call a number above.</p>
    <p data-say="checked">Your messages are up to date.</p>
    <p data-say="numbers">Go to the numbers</p>
  </div>
  <div class="heard" aria-live="polite" data-care-heard></div>
  <div id="messages"></div>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert" data-down>Your messages could not be loaded. Please use a number above now, and try this page again.</p>{/if}

  {#if !data.signedIn}
    <p>Sign in to see your messages. The numbers above need no account.</p>
    {#if form?.text}<p>What you wrote:</p><p class="msg">{form.text}</p>{/if}
    <a class="back" href="/signin">Sign in</a>
  {:else if data.thread}
    <h2>Your messages with the on-call team</h2>
    <p>You asked for help on {when(data.thread.at)}. This is private between you and the on-call team. We can't say how soon someone will write, so please call a number above if you need someone now.</p>
    {#if data.messages.length}
      <ul>
        {#each data.messages as m}<li><h3>{m.role === 'member' ? 'You' : 'On-call professional'}, {when(m.at)}</h3><p class="msg">{m.text}</p></li>{/each}
      </ul>
    {:else if !data.down}<p>No messages yet. You can write first.</p>{/if}
    {#if data.thread.closed}<p class="box"><b>You stopped these messages.</b> Nobody from MCSA can write to you here. The on-call team can still see that you asked for help. To start again, write a message.</p>{/if}
    <form method="POST" action="?/send&t={data.thread.id}#messages" class="fields">
      <input type="hidden" name="id" value={data.thread.id} /><input type="hidden" name="ref" value={data.ref} />
      <label>Write a message<textarea name="text" rows="4" maxlength="2000" required>{form?.text ?? ''}</textarea></label>
      <button>Send</button>
    </form>
    <form method="GET" action="/care#messages"><input type="hidden" name="t" value={data.thread.id} /><button class="ghost">Check for a reply</button></form>
    <p>This page does not update by itself, and your phone will not tell you about a reply.</p>
    {#if !data.thread.closed}
      <form method="POST" action="?/close&t={data.thread.id}#messages"><input type="hidden" name="id" value={data.thread.id} /><button class="ghost">Stop messages</button></form>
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
