<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME, FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-45 Step back, N105 and N106 Goodbye (F190). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{data.left?.done ? 'Thank you' : 'Step back from the team'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code={data.left?.done ? (data.left.was === 'professional' ? 'N105' : 'N106') : 'PR-45'}>
  <h1>{data.left?.done ? 'Thank you' : 'Step back from the team'}</h1>
  {#if form?.message}<p class="box" role={'stayed' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.left?.done}
    <p>Thank you for the time you gave the men here. It mattered.</p>
    <p>You stopped as {data.left.was} on {FMT_DAY.format(new Date(data.left.on))}. Your account is still yours, and help is open to you as always.</p>
    {#if data.did.length}
      <h2>What you did here</h2>
      <dl>{#each data.did as d (d.label)}<div><dt>{d.label}</dt><dd>{d.n}</dd></div>{/each}</dl>
      <p>Only you see this.</p>
    {/if}
    <h2>Anything we could do better?</h2>
    <a class="back" href="/settings/contact">Tell the team</a>
  {:else if data.left}
    <p class="box" role="status"><b>You stop as {data.left.was} on {FMT_DATE_TIME.format(new Date(data.left.on))}.</b> Until then nothing changes, and you can still undo this.</p>
    <form method="POST" action="?/stay"><button>Undo: I stay</button></form>
    {#if data.left.was === 'admin'}<p>If no other admin is left by then, you stay an admin until there is one.</p>{/if}
  {:else}
    <p>You don't have to say why. After you press the button you have {data.hours} hours to undo it. Then:</p>
    <ul class="plain">
      <li>You are signed out, and staff pages are closed to you.</li>
      <li>You are off call and off shift, and get no more staff alerts.</li>
      {#if data.role === 'expert'}<li>Sessions still booked with you are called off, and those men are told.</li><li>A ticket you still hold goes back to the queue when its time runs out.</li>{/if}
      <li>Your own account stays. You can use MCSA like any other man here.</li>
    </ul>
    <p>The admins are told that somebody is stepping back. To come back later, a person must give you the role again.</p>
    {#if data.role === 'expert'}<a class="back" href="/expert/handover">Tell your men first, and name a colleague</a><a class="back" href="/expert/pause">Or pause for a while</a>{/if}
    <form method="POST" action="?/leave"><button>Step back</button></form>
  {/if}
  <a class="back" href={data.left?.done ? '/' : data.role === 'expert' ? '/expert' : '/staff/shift'}>{data.left?.done ? 'Back to the app' : 'Back'}</a>
</main>

<style>
  dl { margin: 0; display: flex; flex-direction: column; gap: 8px; }
  dl div { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--line); padding-bottom: 8px; }
  dd { margin: 0; font-weight: 700; }
</style>
