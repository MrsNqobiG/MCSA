<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
</script>

<!-- PR-17 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>From last night</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-17">
  <h1>From last night</h1>
  <p>These men asked for help before this morning, and nobody has taken their requests. Follow up makes the request yours.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.items.length}
    <ul>
      {#each data.items as t (t.id)}
        <li>
          <h2>{t.tier ? `Tier ${t.tier}` : 'Unassessed'}, asked {when(t.since)}</h2>
          <form method="POST" action="?/followUp"><input type="hidden" name="id" value={t.id} /><button aria-label="Follow up the request of {when(t.since)}">Follow up</button></form>
        </li>
      {/each}
    </ul>
  {:else}<p>None left from last night.</p>{/if}
  <a class="back" href="/expert">Back to the queue</a>
</main>
