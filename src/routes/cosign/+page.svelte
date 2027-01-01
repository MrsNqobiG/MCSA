<!-- F12 · N117 as a list: Plans his brothers asked him to back, the unanswered first. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { tick } from 'svelte';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { checkNow, keepWords, NO_ANSWER_BUTTON, SENDING } from '$lib/keep-words.js';
  import { page } from '$app/state';
  let { data, form } = $props();
  const WORD = { cosigned: 'You co-signed', tweak: 'You suggested a tweak', declined: 'You passed' } as const;
  let noAnswer = $state(''), going = $state<string[]>([]); // two different copies can be on their way at once
  /** he is taken to it when it is the answer to his press, also after 15 s of silence; not for "Checking…", which would take him off the button he has just pressed */
  const say = (line: string) => { noAnswer = line; if (line === NO_ANSWER_BUTTON) void tick().then(() => document.getElementById('asks-said')?.focus()); };
  /** taking a copy back; his place moves to what MCSA said */
  const back = (id: string) => (input: Parameters<ReturnType<typeof keepWords>>[0]) => {
    const then = keepWords(say, NO_ANSWER_BUTTON, (on) => { going = on ? [...going, id] : going.filter((g) => g !== id); })(input);
    return then && (async (r: Parameters<typeof then>[0]) => { await then(r); await tick(); document.getElementById('asks-said')?.focus(); });
  };
</script>

<svelte:head><title>Plans to back · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="asks" data-screen-code="N117" data-state={data.failed ? 'error' : 'ok'}>
  <h1>Plans to back</h1>
  {#if noAnswer}<p id="asks-said" class="said" role="alert" tabindex="-1">{noAnswer}</p><button type="button" class="lk-btn wide" onclick={() => void checkNow(say, async () => { await invalidateAll(); return !data.failed; })}>Check now</button>
  {:else if form?.message}{#if !going.length}<p id="asks-said" class="said" role="status" tabindex="-1">{form.message}</p>{/if}<!-- an earlier answer is not the answer to the press under way -->
  {:else if page.url.searchParams.has('left')}<p class="said" role="alert">The Plan is deleted from this phone, but a copy you shared may not be. If you see it below, take it back. If nothing shows here, sign in or try again, then look here once more.</p>{/if}
  {#if data.failed}<p role="alert">These didn't load. <a href="/cosign">Try again</a></p>
  {:else if data.asks.length === 0}<p role="status">No Plans waiting for you. When a brother from your crew asks, it shows here.</p>
  {:else}
    <ul>
      {#each data.asks as a (a.id)}
        <li><a class="lk-card lk-pad" href="/cosign/{a.id}" data-sveltekit-preload-data="off"><b>{a.title}</b><span>{a.handle}{' · '}{a.answer ? WORD[a.answer] : 'Waiting for you'}</span></a></li>
      {/each}
    </ul>
  {/if}
  {#if data.mine.length}
    <h2>Copies other men have</h2>
    <ul>
      {#each data.mine as m (m.shareId)}
        <li class="mine"><p><b>{m.title}</b><span>{m.by ? `With ${m.by}` : "He can't see it now"}</span></p>
          <form method="POST" action="?/takeBack" use:enhance={back(m.shareId)}><input type="hidden" name="shareId" value={m.shareId} /><button type="submit" class="lk-btn ghost sm" aria-disabled={going.includes(m.shareId)} aria-label="{going.includes(m.shareId) ? SENDING : 'Take it back'}: {m.title}">{going.includes(m.shareId) ? SENDING : 'Take it back'}</button></form></li>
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
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li a { margin: 0; display: flex; flex-direction: column; gap: 4px; min-height: 48px; color: inherit; text-decoration: none; overflow-wrap: anywhere; font-size: calc(16px * var(--lk-a)); }
  .said { font-weight: 700; }
  .mine { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .mine p { display: flex; flex-direction: column; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
