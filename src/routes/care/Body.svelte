<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const fromTeam = $derived(data.messages.filter((m) => m.role !== 'member').length);
  /** where every form of this conversation goes: with how many replies of the team he has on his page, so one that came meanwhile is said */
  const here = $derived(`&t=${data.thread?.id}${data.down ? '' : `&seen=${fromTeam}`}#messages`);
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- M21 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Plain crisis voice. Never promises when someone will answer. -->
<svelte:head><title>Messages</title></svelte:head>
<HelpLink />
<main class="plain-page">
  <h1>Messages</h1>
  {#if data.thread}<a class="back" href="#messages">Go to my messages</a>{/if}
  <PlainNumbersBlock heading="Need help right now? Call." showCopy={false} />
  <!-- every form here ends in #messages: the page loads anew, and the jump puts the focus on what it has to say, so a screen reader says it (an alert that was there from the start is not said) -->
  <div id="messages" class="said" tabindex="-1">
    {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
    {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}
    {#if data.down}<p class="box" role="alert">Your messages could not be loaded. Please use a number above now, and try this page again.</p>{/if}

    {#if data.signedIn && !data.canWrite}
      <!-- L942: this server has no field key. Trying again can't work, so nothing here invites it. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
      <p class="box" role="alert">{form?.text ? 'Not sent. ' : ''}Messages can't be sent now. The fault is on our side. Please use a number above now.</p>
      {#if form?.text}<p>What you wrote:</p><p class="msg">{form.text}</p>{/if}
    {/if}
    {#if data.messages.some((m) => m.lost)}<p class="box" role="alert">One or more messages could not be opened. Please use a number above now.</p>{/if}<!-- ⟦CLINICIAN-UNSIGNED⟧ -->
    {#if data.thread?.closed}<p class="box"><b>You stopped these messages.</b> Nobody from MCSA can write to you here. The on-call team can still see that you asked for help.{data.canWrite ? ' To start again, write a message.' : ''}</p>{/if}
    <!-- L942: what "Check for a reply" found, or what came while he was writing. It stays true when the same address is loaded again. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
    {#if data.looked === 'none' && (!form || ('looked' in form && form.looked))}<p class="box" role="status">No new reply yet. If you need someone now, please use a number above.</p>{:else if data.looked === 'new'}<p class="box" role="status">There is a reply below that was not on this page before you pressed the button.</p>{/if}
    {#if !data.signedIn}<p>Sign in to see your messages. The numbers above need no account.</p>{/if}<!-- in here: the page jumps to this block, and it is never empty -->
  </div>

  {#if !data.signedIn}
    {#if form?.text}<p>What you wrote:</p><p class="msg">{form.text}</p>{/if}
    <a class="back" href="/signin">Sign in</a>
  {:else if data.thread}
    <h2>Your messages with the on-call team</h2>
    <p>You asked for help on {when(data.thread.at)}. This is private between you and the on-call team. We can't say how soon someone will write, so please call a number above if you need someone now.</p>
    {#if data.messages.length}
      <ul>
        {#each data.messages as m}<li><h3>{m.role === 'member' ? 'You' : 'On-call professional'}, {when(m.at)}</h3><p class={m.lost ? '' : 'msg'}>{m.text}</p></li>{/each}
      </ul>
    {:else if !data.down && data.canWrite}<p>No messages yet. You can write first.</p>{/if}
    {#if data.canWrite}<form method="POST" action="?/send{here}" class="fields">
      <input type="hidden" name="id" value={data.thread.id} /><input type="hidden" name="ref" value={form?.ref || data.ref} />
      <label>Write a message<textarea name="text" rows="4" maxlength="2000" required>{form?.text ?? ''}</textarea></label>
      <!-- L942: in one form with his words, so neither button throws away what he is writing; Send stays the first, the one a browser takes by itself -->
      <button>Send</button>
      <button class="ghost" formnovalidate formaction="?/look{here}">Check for a reply</button>
      {#if !data.thread.closed}<button class="ghost" formnovalidate formaction="?/close{here}">Stop messages</button>{/if}
    </form>{:else}
    <form method="GET" action="/care#messages"><input type="hidden" name="t" value={data.thread.id} />{#if !data.down}<input type="hidden" name="seen" value={fromTeam} />{/if}<!-- another address each time: to the same one, with the same #messages, a browser only jumps, and nothing is asked --><input type="hidden" name="look" value={data.ref.slice(0, 8)} /><button class="ghost">Check for a reply</button></form>
    {#if !data.thread.closed}
      <form method="POST" action="?/close{here}"><input type="hidden" name="id" value={data.thread.id} /><button class="ghost">Stop messages</button></form>
    {/if}{/if}
    <p>This page does not update by itself, and your phone will not tell you about a reply.</p>
    {#if data.others.length}
      <h2>Earlier</h2>
      <ul class="plain">{#each data.others as o (o.id)}<li><a class="back" href="/care?t={o.id}">Messages from {when(o.at)}</a></li>{/each}</ul>
    {/if}
  {:else}
    {#if !data.down}<p>You have no messages here.</p>{/if}
    <!-- L942: his thread can't be shown now, and what he wrote is still his: here it is, and it can be sent again -->
    {#if data.canWrite && form && 'text' in form && form.text && form.id}
      <form method="POST" action="?/send&t={form.id}#messages" class="fields">
        <input type="hidden" name="id" value={form.id} /><input type="hidden" name="ref" value={form.ref || data.ref} />
        <label>What you wrote<textarea name="text" rows="4" maxlength="2000" required>{form.text}</textarea></label>
        <button>Send</button>
      </form>
    {/if}
  {/if}
  <AppLink />
</main>
