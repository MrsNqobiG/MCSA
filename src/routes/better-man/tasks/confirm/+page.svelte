<!-- BM-32 · Confirm a finished task [D] (Screens List §3; Δ014, Δ061). L1129: real for a brother who co-signed a Plan. He hears of it only when the
     man taps "Let him know". A professional or a grootman can't set tasks yet (§12.6), so nothing of theirs shows here. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Confirm a finished Plan · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="confirm lk-open" data-screen-code="BM-32">
  <h1>Confirm a finished Plan</h1>
  {#if !data.signedIn}<p>Sign in to see Plans you co-signed. <a href="/signin?next=/better-man/tasks/confirm">Sign in</a></p>
  {:else if data.failed}<p role="alert">These didn't load. <a href="/better-man/tasks/confirm">Try again</a></p>
  {:else if !data.waiting.length}<p role="status">Nothing to confirm. When a brother finishes a Plan you co-signed and lets you know, it shows here.</p>
  {:else}
    <ul>
      {#each data.waiting as w (w.id)}
        <li><a class="one" href="/cosign/{w.id}" data-sveltekit-preload-data="off"><b>{w.title}</b><span>{w.handle} says he finished it</span></a></li>
      {/each}
    </ul>
  {/if}
  <p class="links"><a href="/cosign">Plans to back</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .confirm { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, p { margin: 0; }
  p a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--lk-hair); }
  li { border-top: 1px solid var(--lk-hair); }
  .one { display: flex; flex-direction: column; gap: 4px; min-height: 48px; padding: 16px 0; color: inherit; text-decoration: none; overflow-wrap: anywhere; }
  .one b { font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-ink); }
  .one span { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .links { display: flex; flex-wrap: wrap; gap: 4px 18px; }
</style>
