<!-- F222 (PR-33) May a professional give his name to a colleague? His yes is the only thing that shares it. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧
     The words he says yes to have a version: WORDING in $lib/server/referrals. Change them, change it. Yes and no are the same size. Nothing kept on the phone. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const r = $derived(data.r);
</script>

<svelte:head><title>Passing you on · Men's Conference SA</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
  <main data-screen-code="PR-33" data-state={r?.status ?? data.state}>
    <h1>{r ? (r.status === 'waiting' ? `May ${r.from} give your name to ${r.to}?` : `${r.from} and ${r.to}`) : 'Passing you on'}</h1>
    {#if form?.message && !form.ok}<p class="box" role="alert">{form.message}</p>{/if}
    {#if data.state === 'signed_out'}<p>Sign in to answer this.</p><a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Nothing was shared. Open it again in a moment.</p>
    {:else if !r}<p class="box" role="status">This question is not there any more. Nothing was shared.</p>
    {:else if r.status === 'waiting'}
      <p>{r.from} thinks {r.to} could help you better. Nothing has been shared.</p>
      <ul>
        <li><b>If you say yes,</b> {r.to} gets the name you use here, and that {r.from} sent you. Nothing you said, and no reason.</li>
        <li>{r.from} sees whether you booked with {r.to}. Not when, and not what about.</li>
        <li>You still choose. You book only if you want to, and you can stop this later.</li>
        <li><b>If you say no,</b> nothing is shared and nothing changes with {r.from}. They see that you said no.</li>
      </ul>
      <form method="POST"><button class="lk-btn ghost wide" name="say" value="yes">Yes, give my name</button><button class="lk-btn ghost wide" name="say" value="no">No, don't</button></form>
    {:else if r.status === 'agreed'}
      <p class="box" role="status">You said yes. {r.to} has the name you use here.</p>
      {#if r.bookable}<a class="lk-btn wide" href="/?screen=experts">Find {r.to} and book</a>{:else}<p>You can't book {r.to} right now. Any other professional in the list is fine too.</p>{/if}
      <form method="POST"><p>Changed your mind? {r.to} won't see your name here any more. They may already have read it.</p><button class="lk-btn ghost wide" name="say" value="no">Stop sharing my name</button></form>
    {:else if r.status === 'refused'}<p class="box" role="status">You said no. {r.to} does not see your name here.</p>
    {:else}<p class="box" role="status">This is closed. There is nothing for you to do.</p>{/if}
    <a class="quiet" href="/bookings">My bookings</a>
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  h1 { overflow-wrap: anywhere; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; line-height: 1.5; overflow-wrap: anywhere; }
  form { display: flex; flex-direction: column; gap: 12px; }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
