<!-- F35 (N34): every consent he gave or took back, with the date. Plain words: a proof screen. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { saveFile, asText } from '$lib/receipt-file';
  import ConsentWaits from '$lib/ConsentWaits.svelte';
  let { data } = $props();
  let said = $state('');
  function download() {
    saveFile('mcsa-my-receipts.txt', data.list.map(asText).join('\n\n----\n\n'));
    said = 'Your file should download now: mcsa-my-receipts.txt.';
  }
</script>

<svelte:head><title>Your receipts · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="receipts" data-screen-code="N34" data-state={data.state}>
    <h1>Your receipts</h1>
    <p class="lede">Each time you say yes or no to how we use your data, we keep a receipt.</p>
    {#if data.state === 'failed'}
      <p role="alert" class="failed">We couldn't load this just now. It may be our side. <a href={page.url.pathname} data-sveltekit-reload>Try again</a></p>
    {:else if data.state === 'signed_out'}
      <p>Sign in to see your receipts. Help never needs an account.</p><a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if !data.list.length}<ConsentWaits /><EmptyState icon="book" text="No receipts yet." />
    {:else}
      <ConsentWaits />
      <ul class="lk-card lk-rows" aria-label="Your receipts">
        {#each data.list as r (r.n)}
          <li><a class="lk-row" href="/privacy/receipts/{r.n}"><span class="tx"><b>{r.listTitle}: {r.granted ? 'yes' : 'no'}</b><small><time datetime={r.at}>{r.when}</time></small></span></a></li>
        {/each}
      </ul>
      <p class="lk-note">A file you download stays on this phone after you log out. Anyone using the phone can open it.</p>
      <button class="lk-btn ghost wide" onclick={download}>Download all receipts</button>
      <p role="status">{said}</p>
    {/if}
    <p><a class="back" href="/?screen=privacy" data-sveltekit-reload>Back to the privacy centre</a></p>
  </main>
</LookPage>

<style>
  .failed a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
  .receipts { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; }
  .lk-row { min-height: 56px; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
