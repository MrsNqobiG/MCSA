<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-25 Before the session (F363). ⟦CLINICIAN-UNSIGNED⟧ ⟦LAWYER-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Before the session</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-25">
  <h1>{data.startedAt ? 'The session has started' : 'Before the session'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Open it again in a moment. You can go on with him.</p>
  {:else if data.state === 'none'}<p class="box" role="status">There is no session to start here now. You can start one from an hour before its time.</p>
  {:else}
    <p>{data.handle}, {data.at ? WHEN.format(data.at) : ''} · {data.mode}</p>
    {#if data.startedAt}
      <p class="box" role="status">Started at {WHEN.format(data.startedAt)}. That is written down.</p>
      <p>If he is in danger now, do what you agreed with him, and tell the on-call desk.</p>
      <a class="back" href="/expert/notes/{data.id}">Your note about this session</a>
      <a class="back" href="/expert/tasks">Set him a task</a>
    {:else}
      <p>{data.first ? 'This is your first session with him here.' : 'You have had a session with him here before.'} {data.lead}</p>
      <form method="POST" class="fields">
        <input type="hidden" name="wording" value={data.wording} />
        {#each data.lines as l (l.id)}<label class="tick"><input type="checkbox" name="line" value={l.id} required checked={form?.ticked?.includes(l.id)} /> <span>{l.text}</span></label>{/each}
        <p>{data.keepOut}</p>
        <button>Start the session</button>
      </form>
    {/if}
  {/if}
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>
