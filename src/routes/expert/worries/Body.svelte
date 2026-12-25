<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- PR-11 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Worried about a man</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-11">
  <h1>Worried about a man</h1>
  <p>Someone is worried about a man and told the on-call team. It is care, not a report. The first to claim one can read who it is about.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.done === 'closed'}<p class="box" role="status">Recorded. That worry is closed.</p>{/if}
  {#if data.done === 'back'}<p class="box" role="status">You put it back. It waits for the others again.</p>{/if}

  <h2>Yours</h2>
  {#if data.mine.length}
    <ul>
      {#each data.mine as m (m.id)}
        <li>
          <h3>From {when(m.since)}</h3>
          <p>Yours until {when(m.until)}. After that others can take it.</p>
          {#if m.unread}<p><b>There is something here you have not read.</b></p>{/if}
          <a class="back" href="/expert/worries/{m.id}">Open the worry from {when(m.since)}</a>
        </li>
      {/each}
    </ul>
  {:else}<p>You hold none.</p>{/if}

  <h2>Waiting</h2>
  {#if !data.onCall}<p>You are not on call, so what waits is not shown. Go on call on the expert desk.</p>
  {:else if data.waiting.length}
    <ul>
      {#each data.waiting as m, i (m.id)}
        <li>
          <h3>{i + 1}. Waiting since {when(m.since)}</h3>
          <p>{m.reports === 1 ? 'One message.' : `${m.reports} messages about the same man.`}</p>
          <form method="POST" action="?/claim"><input type="hidden" name="id" value={m.id} /><button aria-label="Claim number {i + 1}">Claim</button></form>
        </li>
      {/each}
    </ul>
  {:else}<p>Nothing is waiting.</p>{/if}
  <form method="GET" action="/expert/worries"><button class="ghost">Check again</button></form>
  <a class="back" href="/expert">Back to the expert desk</a>
</main>
