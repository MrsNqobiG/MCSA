<!-- X-37 Make it work for you, for a grootman (F404). The pages behind it are the ones every man has. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Make it work for you · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="comfort" data-screen-code="X-37">
  <h1>Make it work for you</h1>
  {#if data.down}<p role="alert">MCSA didn't answer. Open this page again in a moment.</p>
  {:else if !data.his}<p role="status">You don't walk with anyone as a grootman now. You can still set these in your settings.</p><p><a href="/">Back to the app</a></p>
  {:else}
    <p>All of this is up to you, and you can change it at any time.</p>
    <section><h2>Your language</h2><p>Some words may still show in English while a person checks the others.</p><a class="lk-btn wide ghost" href="/settings/language">Choose your language</a></section>
    <section><h2>Easier to read or hear</h2><p>Bigger words, light or dark, stronger contrast, more space, less movement. It stays on this phone, and nobody is told.</p><a class="lk-btn wide ghost" href="/access">Change how it looks and reads</a></section>
    <section><h2>What you are told, and when</h2><p>Choose what the app tells you about, and your quiet hours.</p><a class="lk-btn wide ghost" href="/settings/notifications">Notifications</a></section>
    <a class="lk-btn wide" href="/grootman">Skip for now, or done</a>
  {/if}
</main>
</LookPage>

<style>
  .comfort { display: flex; flex-direction: column; gap: 18px; }
  section { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2, p { margin: 0; }
  p { font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
