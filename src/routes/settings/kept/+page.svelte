<!-- F502 (GM-11, N29, N12, N121, N122): the last lists he saw, read from this phone. With no signal the four pages lead here. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { hisPhone } from '$lib/his-phone.js';
  import { forgetLists, keptLists, type KeptList } from '$lib/kept-lists';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  const NAMES = { men: ['Your men', '/grootman'], bookings: ['Your bookings', '/bookings'], events: ['Events', '/events'], partners: ['Community partners', '/partners'] } as const;
  let view = $state<'loading' | 'ok' | 'none' | 'error'>('loading'), lists = $state<KeptList[]>([]), said = $state(''), line = $state<HTMLElement>();
  async function show() { try { lists = (await hisPhone()) ? await keptLists() : []; view = lists.length ? 'ok' : 'none'; } catch { view = 'error'; } }
  async function forget() { try { await forgetLists(); lists = []; view = 'none'; said = 'Deleted from this phone.'; } catch { said = 'That did not delete. Try again.'; } await tick(); line?.focus(); }
  onMount(() => { void show(); });
</script>

<svelte:head><title>Lists on this phone · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-kept={view}>
    <h1>Lists on this phone</h1>
    <p>For when you have no signal: your men, your bookings, events and partners, as you last saw them. Encrypted, and deleted when you log out.</p>
    <p role="status" tabindex="-1" bind:this={line}>{said}</p>
    {#if view === 'loading'}<p role="status" class="lk-wait">Loading…</p>
    {:else if view === 'error'}<p role="alert">This phone's storage didn't answer.</p><button class="lk-btn wide" onclick={() => void show()}>Try again</button>
    {:else if view === 'none'}<p>Nothing is kept here. Open one of those pages when you have signal, and it is here next time.</p>
    {:else}
      {#each lists as l (l.list)}
        <section aria-labelledby="k-{l.list}" data-list={l.list}>
          <h2 id="k-{l.list}">{NAMES[l.list][0]}</h2>
          <p class="lk-meta">As of {FMT_DATE_TIME.format(l.at)}. It may have changed. <a href={NAMES[l.list][1]}>Open the page</a></p>
          <ul>{#each l.rows as r, i (i)}<li><b>{r.t}</b>{#each r.d as d, j (j)}<span>{d}</span>{/each}</li>{/each}</ul>
        </section>
      {/each}
      <button class="lk-btn ghost wide" onclick={() => void forget()}>Delete these from this phone</button>
    {/if}
    <p><a href="/?screen=settings" data-sveltekit-reload>Back to Settings</a></p>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; overflow-wrap: anywhere; } p:focus { outline: none; } p:empty { display: none; }
  h2 { font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; margin: 0; }
  a { color: inherit; display: inline-flex; min-height: 48px; align-items: center; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; gap: 4px; padding: 12px 0; border-top: 1px solid var(--t-line); overflow-wrap: anywhere; }
</style>
