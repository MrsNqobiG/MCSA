<!-- F319: in place of a private page once MCSA has said that nobody is signed in. Never whose page it is. Help first, as on every page. -->
<script>
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  /** Somebody wrote on this page before the answer came (typed-by.js), and it is still in a box: then the sign-in opens beside it, so the words are not lost */
  const typed = !!sessionStorage.getItem('mcsa.typed.' + location.pathname) && [...document.querySelectorAll('textarea, input')].some((b) => /** @type {HTMLInputElement} */ (b).value !== /** @type {HTMLInputElement} */ (b).defaultValue);
  /** @type {HTMLHeadingElement} */
  let title;
  onMount(() => { title.focus(); });
</script>

<HelpLink />
<LookPage>
  <main data-private-hidden>
    <h1 tabindex="-1" bind:this={title}>Sign in to see this page</h1>
    <p>Nothing was deleted. What is kept on this phone is here again when its owner signs in. Help never needs an account.</p>
    {#if typed}<p>The words just typed are still in this page. Sign in opens beside it: come back here afterwards, and don't close this page.</p>{/if}
    <a class="lk-btn wide" href="/signin" target={typed ? '_blank' : undefined} data-sveltekit-reload>Sign in{typed ? ' (opens beside this page)' : ''}</a>
  </main>
</LookPage>

<style>
  main { padding: 16px; }
  h1:focus { outline: none; }
</style>
