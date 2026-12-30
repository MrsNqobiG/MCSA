<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import SettingsList from '$lib/SettingsList.svelte';
  let { data } = $props();
</script>

<!-- AD-14 Config (F213). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Numbers the app runs on</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-14">
  <h1>Numbers the app runs on</h1>
  <p>These can't be changed here. When you decide one, tell the build team and it is changed for everyone.</p>
  <p>Nothing on this page touches help. The rules for help requests are not here: only a clinician can set them, by signing them.</p>
  <h2>AI</h2>
  <p>{data.ai}</p>
  <SettingsList settings={data.settings} />
  <a class="back" href="/admin/man-power">How men earn Man Power</a>
  <a class="back" href="/admin/grootmen/settings">Grootman settings</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>
