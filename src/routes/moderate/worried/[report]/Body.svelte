<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- MD-14 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Worried flag</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-14">
  <h1>Worried flag</h1>
  {#if data.flag}
    <p class="box">A worried flag exists for this member. It is with the on-call team, not with you.</p>
    <p>Someone may be going through a hard time. Keep that in mind when you decide on the report. A flag is never a reason to punish a man.</p>
    <p>You can't see what was written or who sent it. Don't ask him about it.</p>
  {:else if data.flag === false}
    <p class="box">No worried flag is open for this member.</p>
  {:else}
    <p class="box">We can't show this. The report does not name a man we can look up, or it is about you.</p>
  {/if}
  <a class="back" href="/moderate">Back to the moderator desk</a>
</main>
