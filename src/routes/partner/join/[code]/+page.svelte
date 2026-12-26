<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const s = $derived(data.state);
</script>

<!-- N123 A community partner opens his link (F268). ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>Community partner</title><meta name="robots" content="noindex" /></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N123" data-state={s?.state ?? 'down'}>
  <h1>{s?.state === 'open' ? 'Be a community partner of MCSA' : 'Community partner'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !s}<p class="box" role="alert">This page could not be loaded. Open the link again in a moment.</p>
  {:else if data.did === 'wrong' && s.state === 'over'}<p class="box" role="status">Thank you. The link is closed and the admins are told.</p>
  {:else if s.state === 'used'}<p>Somebody has used this link already. If it was not you, tell the admin who sent it.</p>
    {#if data.me}<a class="back" href="/partner">My partner page</a>{/if}
  {:else if s.state === 'over'}<p>This link does not work any more. Ask the admin who sent it for a new one.</p>
  {:else if s.state !== 'open'}<p>We do not know this link. Copy the whole link and open it again.</p>
  {:else}
    <p>This link is for <b>{s.name}</b>. Men find community partners from A to Z. Nobody can pay for a place.</p>
    <h2>What happens next</h2>
    <ol>
      <li>You write what you offer, what it costs and in which province.</li>
      <li>You sign how partners work here.</li>
      <li>You read what to do when a man is not well.</li>
      <li>An admin checks who you are. Then men can see your listing.</li>
    </ol>
    {#if !data.me}
      <h2>Sign in first</h2>
      <p>Your listing is kept with an account here. Men never see which account. Sign in, or make one. Then open this link again.</p>
      <a class="back" href="/signin">Sign in</a>
      <a class="back" href="/">Make an account</a>
    {:else if data.me.member}
      <form method="POST" action="?/yes" class="fields"><p>You are signed in as <b>{data.me.handle}</b>.</p><button>Accept and start</button></form>
    {:else}<p class="box">You are signed in as {data.me.handle}, who has a staff role. Use an account with no staff role.</p>{/if}
    <h2>Not for you?</h2>
    <p>Close the link. The admins are told that it went to the wrong person. They don't see who you are.</p>
    <form method="POST" action="?/wrong"><button class="ghost">This isn't me. Close the link</button></form>
  {/if}
  {#if data.me}<a class="back" href="/">Go to the app</a>{/if}
</main>

<style>ol { padding-left: 22px; margin: 0; display: flex; flex-direction: column; gap: 6px; }</style>
