<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- PR-19 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Practice shift</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-19">
  <p class="box"><b>PRACTICE: not a real person.</b> Nothing here is sent or kept. Real requests are on the queue, and they still wait for you there.</p>
  <h1>{data.step.title}</h1>
  <p>Step {data.at} of {data.of}</p>
  <ul>{#each data.step.shown as line (line)}<li>{line}</li>{/each}</ul>
  {#if data.step.does}<p>{data.step.does}</p>{/if}
  {#if data.step.id === 'reason'}<label for="try">Your reason (practice, it is not sent)</label><input id="try" autocomplete="off" />{/if}
  {#if data.step.id === 'messages'}<label for="try">Write to him (practice, it is not sent)</label><textarea id="try" rows="3" autocomplete="off"></textarea>{/if}
  {#if data.step.next}<a class="back" href="/expert/practice?step={data.step.next}">{data.step.tries}</a>{:else}<a class="back" href="/expert/practice">Start again</a>{/if}
  <a class="back" href="/expert">Leave practice, back to the real queue</a>
</main>
