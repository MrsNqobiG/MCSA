<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import { ago } from '$lib/ago.js';
  let { data }: Pick<PageProps, 'data'> = $props();
  const a = $derived(data.alert);
</script>

<!-- PR-07 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>On-call alert</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-07">
  <h1>On-call alert</h1>
  <p class="box">Demo data: this build is a prototype. The on-call team is not a real one.</p>
  {#if !a}<p>You had no alert in the last day.</p>
  {:else if a.state === 'waiting'}<p><b>{a.tier ? `Tier ${a.tier}` : 'Unassessed'}: a man is waiting.</b> His request came in {ago(+new Date(a.since), data.now)}. Nobody has it yet.</p>
  {:else if a.state === 'yours'}<p><b>You have him.</b></p><a class="back" href="/expert/ticket/{a.ticketId}">Open his request</a>
  {:else if a.state === 'taken'}<p><b>Another professional has him.</b></p>
  {:else}<p>That request is closed.</p>{/if}
  <p>{data.waiting === 0 ? 'Nobody is waiting in the queue now.' : data.waiting === 1 ? '1 request is waiting in the queue.' : `${data.waiting} requests are waiting in the queue.`}</p>
  <form method="GET" action="/expert"><button>Open queue</button></form>
</main>
