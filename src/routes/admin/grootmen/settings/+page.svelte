<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import SettingsList from '$lib/SettingsList.svelte';
  let { data } = $props();
</script>

<!-- GM-46 Grootman settings (F204). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Grootman settings</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="GM-46">
  <h1>Grootman settings</h1>
  <p>These can't be changed here. When you decide one, tell the build team and it is changed for everyone.</p>
  <SettingsList settings={data.settings} />
  <p><a href="/admin/grootmen">Back to grootmen</a></p>
</main>
