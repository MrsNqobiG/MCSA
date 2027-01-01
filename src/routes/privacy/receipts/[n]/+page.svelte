<!-- F35 (ST-19): one receipt, with the words we have for it. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ConsentWaits from '$lib/ConsentWaits.svelte';
  import { asText, saveFile, UNSEEN } from '$lib/receipt-file';
  let { data } = $props();
  const r = $derived(data.receipt);
  let said = $state('');
</script>

<svelte:head><title>Receipt · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="receipt" data-screen-code="ST-19" data-state={data.state}>
    {#if data.state === 'failed'}
      <h1>Receipt</h1><p role="alert" class="failed">We couldn't load this just now. It may be our side. <a href={page.url.pathname} data-sveltekit-reload>Try again</a></p>
    {:else if !r}
      <h1>Receipt</h1><p>Sign in to see your receipts. Help never needs an account.</p><a class="lk-btn wide" href="/signin">Sign in</a>
    {:else}
      <h1>{r.title}</h1>
      <ConsentWaits />
      <dl class="lk-card lk-pad">
        <dt>Your answer</dt><dd>{r.status}</dd>
        <dt>When we got it</dt><dd><time datetime={r.at}>{r.when}</time></dd>
        <dt>With</dt><dd>Men's Conference SA</dd>
        <dt>Wording version</dt><dd>{r.version}</dd>
      </dl>
      <h2>The words we have for this answer</h2>
      <blockquote class="lk-card lk-pad">{r.wording}</blockquote>
      {#if r.unseen}<p>{UNSEEN}</p>{/if}
      {#if r.canChange}<a class="lk-btn wide" href="/?screen=privacy" data-sveltekit-reload>Change this</a>{/if}
      <p class="lk-note">A file you download stays on this phone after you log out. Anyone using the phone can open it.</p>
      <button class="lk-btn ghost wide" onclick={() => { saveFile(`mcsa-receipt-${r.n}.txt`, asText(r)); said = `Your file should download now: mcsa-receipt-${r.n}.txt.`; }}>Download</button>
      <p role="status">{said}</p>
    {/if}
    <p><a class="back" href="/privacy/receipts">All your receipts</a></p>
  </main>
</LookPage>

<style>
  .failed a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
  .receipt { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, h2, dd, blockquote { margin: 0; overflow-wrap: anywhere; }
  dl { margin: 0; display: grid; gap: 4px; }
  dt { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  dd { margin-bottom: 10px; }
  blockquote { white-space: pre-line; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
