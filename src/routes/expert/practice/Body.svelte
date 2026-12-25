<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- PR-19 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Practice shift</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-19">
  <p class="box"><b>PRACTICE: not a real person.</b> What you type here is not sent or kept. We keep when you practised and how far you got; you and the admins can see that. Real requests are on the queue, and they still wait for you there.</p>
  <h1>{data.step.title}</h1>
  <p>Step {data.at} of {data.of}</p>
  <ul>{#each data.step.shown as line (line)}<li>{line}</li>{/each}</ul>
  {#if data.step.does}<p>{data.step.does}</p>{/if}
  {#if data.step.id === 'reason'}<label for="try">Your reason (practice, it is not sent)</label><input id="try" autocomplete="off" />{/if}
  {#if data.step.id === 'messages'}<label for="try">Write to him (practice, it is not sent)</label><textarea id="try" rows="3" autocomplete="off"></textarea>{/if}
  {#if data.step.next}<form method="POST" action="?/go"><input type="hidden" name="run" value={data.run} /><input type="hidden" name="next" value={data.step.next} /><button>{data.step.tries}</button></form>{:else}<p role="status">{data.saved ? 'This practice is in your record.' : 'This practice was not recorded.'}</p><a class="back" href="/expert/practice">Start again</a>{/if}
  {#if data.runs?.length}<h2>Your practice shifts</h2><ul>{#each data.runs as r (r.id)}<li><p>{when(r.startedAt)}: {r.finishedAt ? 'finished' : `stopped at step ${r.reached} of ${data.of}`}</p></li>{/each}</ul>{/if}
  <a class="back" href="/expert">Leave practice, back to the real queue</a>
</main>
