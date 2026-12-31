<!-- BM-06 Downloads for offline (first drafted by Gemini, batch 12; recovered 22 Dec 2026, G36). Lists only what the phone has
     really kept (src/lib/saved-pictures.ts), with measured sizes. Courses and talks cannot be downloaded yet. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { keptPictures, removePictures, sizeText, type Kept } from '$lib/saved-pictures';

  let items = $state<Kept[] | null | undefined>(undefined); // undefined: still reading; null: this browser won't say
  let busy = $state(false);
  let said = $state('');
  const total = $derived((items ?? []).reduce((n, k) => n + k.bytes, 0));
  onMount(async () => { items = await keptPictures(); });

  async function remove(k: Kept) {
    if (busy) return;
    busy = true;
    said = '';
    const gone = await removePictures(k.id);
    items = await keptPictures();
    said = gone ? `${k.label} removed. ${sizeText(k.bytes)} freed.` : `Couldn't remove ${k.label.toLowerCase()}. Try again.`;
    busy = false;
  }
</script>

<svelte:head><title>Downloads · Men's Conference SA</title><meta name="description" content="See which pictures Men's Conference SA keeps on this phone, how much room they take, and remove the ones you don't want." /></svelte:head>

<HelpLink />
<LookPage>
  <main class="downloads" data-screen-code="BM-06" data-state={items === undefined ? 'loading' : items === null ? 'unavailable' : 'ok'}>
    <h1>Downloads for offline</h1>
    <p class="lede">Pictures are kept on this phone after the first download, so you don't pay for them twice.</p>
    {#if items === undefined}<p role="status">Reading this phone…</p>
    {:else if items === null}<p role="status">This browser won't say what it has kept.</p>
    {:else}
      <ul class="list" aria-label="Kept on this phone">
        {#each items as k (k.id)}
          <li class="panel" data-kind={k.id} data-count={k.count}>
            <p><strong>{k.label}</strong><br />{k.count === 0 ? 'None kept' : `${k.count} kept, ${sizeText(k.bytes)}`}</p>
            {#if k.count > 0}<button type="button" class="lk-btn ghost" disabled={busy} aria-label="Remove {k.label.toLowerCase()}" onclick={() => remove(k)}>Remove</button>{/if}
          </li>
        {/each}
      </ul>
      <p>Total: <strong>{sizeText(total)}</strong></p>
    {/if}
    <p class="said" role="status" aria-live="polite">{said}</p>
    <p class="small">A removed picture downloads again, using data, when a screen needs it. Pictures stay on the phone after you log out.</p>
    <p class="small">The help numbers and the app itself are always kept. Courses and talks can't be downloaded yet.</p>
    <p><a class="back" href="/welcome/ready">What works without signal</a></p>
    <p><a class="back" href="/settings/phone-mode">Phone mode</a></p>
  </main>
</LookPage>

<style>
  .downloads { display: flex; flex-direction: column; gap: var(--rel-md); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .panel p { margin: 0; }
  .panel .lk-btn { min-height: 48px; }
  .said { min-height: 1.4em; margin: 0; font-weight: 700; }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
