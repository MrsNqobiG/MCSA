<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- F12 · N117 as a list: Plans his brothers asked him to back, the unanswered first. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { endedForOwner } from '$lib/share-ended';
  import { tick } from 'svelte';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  let { data, form } = $props();
  const WORD = { cosigned: 'You co-signed', tweak: 'You suggested a tweak', declined: 'You passed' } as const, DONE = { confirmed: 'Finished: you confirmed it', not_yet: 'You said not yet' } as const;
</script>

<svelte:head><title>Plans to back · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="asks lk-open" data-screen-code="N117" data-state={data.failed ? 'error' : 'ok'}>
  <h1>Plans to back</h1>
  {#if form?.message}<p id="asks-said" class="said" role="status" tabindex="-1">{form.message}</p>
  {:else if page.url.searchParams.has('left')}<p class="said" role="alert">The Plan is deleted from this phone, but a copy you shared may not be. If you see it below, take it back. If nothing shows here, sign in or try again, then look here once more.</p>{/if}
  {#if data.failed}<p role="alert">These didn't load. <a href="/cosign">Try again</a></p>
  {:else if data.asks.length === 0}<p role="status">No Plans waiting for you. When a brother from your crew asks, it shows here.</p>
  {:else}
    <ul>
      {#each data.asks as a (a.id)}
        <li><a class="ask-row" href="/cosign/{a.id}" data-sveltekit-preload-data="off"><b>{a.title}</b><span>{a.handle}{' · '}{a.done === 'told' ? 'He says he finished it. Waiting for you' : a.done ? DONE[a.done] : a.answer ? WORD[a.answer] : 'Waiting for you'}</span></a></li>
      {/each}
    </ul>
  {/if}
  {#if data.mine.length}
    <h2>What you shared</h2>
    <ul>
      {#each data.mine as m (m.shareId)}
        <li class="mine"><p><b>{m.title}</b><span>{m.ended ? endedForOwner(m.kind) : m.by ? `With ${m.by}` : 'With your grootman'}</span></p>
          <form method="POST" action="?/takeBack" use:enhance={() => async ({ update }) => { await update(); await tick(); document.getElementById('asks-said')?.focus(); }}><input type="hidden" name="shareId" value={m.shareId} /><button type="submit" class="lk-btn ghost sm" aria-label="Take it back: {m.title}">Take it back</button></form></li>
      {/each}
    </ul>
  {/if}
  <p><a href="/better-man/plans">My plans</a></p>
</main>
</LookPage>

<style>
  .asks { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0; border-bottom: 1px solid var(--lk-hair); }
  li { border-top: 1px solid var(--lk-hair); }
  li b { font: 500 calc(26px * var(--lk-a)) / 1.12 var(--lk-display); }
  li a { margin: 0; padding: 16px 0; display: flex; flex-direction: column; gap: 4px; min-height: 48px; color: inherit; text-decoration: none; overflow-wrap: anywhere; font-size: calc(16px * var(--lk-a)); }
  .said { font-weight: 700; }
  .mine { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 16px 0; }
  .mine p { display: flex; flex-direction: column; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
