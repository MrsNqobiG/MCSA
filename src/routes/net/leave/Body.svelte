<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- HP-18 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Remove or leave</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="HP-18">
  <h1>{data.his ? `Leave ${data.handle}'s Net?` : `Remove ${data.handle}?`}</h1>
  <p>Nobody is told.</p>
  <form method="POST"><input type="hidden" name="handle" value={data.handle} /><input type="hidden" name="his" value={data.his ? '1' : '0'} /><button>{data.his ? 'Leave' : 'Remove'}</button></form>
  <a class="back" href="/net">Cancel</a>
</main>
