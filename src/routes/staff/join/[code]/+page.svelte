<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
</script>

<!-- MD-26 Join by invite link (F219). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Join as a moderator</title><meta name="robots" content="noindex" /></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-26" data-state={data.state}>
  <h1>{data.state === 'open' ? "You've been invited to moderate for MCSA" : 'Join as a moderator'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open the link again in a moment.</p>
  {:else if data.did === 'yes' && data.state === 'used'}
    <p class="box" role="status">Thank you. An admin must now agree. You get a notice in the app when that is done.</p>
    <p>Then you are signed out. When you sign in again you set up a second step, you read what is written down about you, and you do a short training.</p>
  {:else if data.did === 'wrong' && data.state === 'over'}<p class="box" role="status">Thank you. The link is closed and the admins are told.</p>
  {:else if data.state === 'used'}<p>Somebody has used this link already. If it was not you, tell the admin who sent it.</p>
  {:else if data.state === 'over'}<p>This link does not work any more. Ask the admin who sent it for a new one.</p>
  {:else if data.state === 'unknown'}<p>We do not know this link. Copy the whole link and open it again.</p>
  {:else}
    <p>Moderators keep the Firesides fair and safe. They read what men report and decide what stays.</p>
    <h2>What happens next</h2>
    <ol>
      <li>You say yes. A different admin must agree too.</li>
      <li>You are signed out. You sign in again and set up a second step.</li>
      <li>You read what is written down about you while you work here.</li>
      <li>You do a short training and sign it. Only then do the queues open to you.</li>
    </ol>
    {#if !data.me}
      <h2>Sign in first</h2>
      <p>The role goes to your account here. Sign in, or make an account with a name that is not your real name. Then open this link again.</p>
      <a class="back" href="/signin">Sign in</a>
      <a class="back" href="/">Make an account</a>
    {:else if data.me.member}
      <form method="POST" action="?/yes" class="fields"><p>You are signed in as <b>{data.me.handle}</b>.</p><button>Accept and continue</button></form>
    {:else}<p class="box">You are signed in as {data.me.handle}, who has a staff role already. This link is for somebody new.</p>{/if}
    <h2>Not for you?</h2>
    <p>If nobody spoke to you about this, close the link. The admins are told that it went to the wrong person. They don't see who you are.</p>
    <form method="POST" action="?/wrong"><button class="ghost">This isn't me. Close the link</button></form>
  {/if}
  {#if data.me}<a class="back" href="/">Go to the app</a>{/if}
</main>

<style>
  ol { padding-left: 22px; margin: 0; display: flex; flex-direction: column; gap: 6px; }
</style>
