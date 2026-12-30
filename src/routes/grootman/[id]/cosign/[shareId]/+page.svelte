<!-- Batch 12 part 2 · N117 Co-sign request (co-signer's view) [D]. Built by the Screens builder, 19 Dec 2026. "@handle asked
     you to back a goal." → the Plan and only what he shared → "You can't change or stop his goal." → Co-sign → Suggest a
     tweak (one line) → "I'm worried about him" goes to the help numbers (a grootman never handles a crisis alone: NODE
     A14 → A7; the grootman worry card is the Crisis team's). "Not me this time" is not built: the server has no decline.
     Both forms post to the server, so they work with JavaScript off. -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  import { invalidateAll } from '$app/navigation';
  import { checkNow, keepWords, NO_ANSWER, NO_ANSWER_BUTTON, SENDING } from '$lib/keep-words.js';

  let { data, form } = $props();
  let noAnswer = $state(''), going = $state(0);
  const say = (line: string) => { noAnswer = line; }, sending = (on: boolean) => { going += on ? 1 : -1; };
  const send = keepWords(say, NO_ANSWER, sending), press = keepWords(say, NO_ANSWER_BUTTON, sending);
</script>

<svelte:head><title>Co-sign request · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="cs" data-screen-code="N117">
  <h1>@{data.handle} asked you to back a goal</h1>
  <section class="lk-card lk-pad" aria-labelledby="n117-plan">
    <h2 id="n117-plan">{data.share.title}</h2>
    <p>{data.share.step}</p>
    <p class="meta">Days he showed up: {data.share.daysShowedUp}</p>
  </section>
  <p class="meta">This is all he chose to share. You can't change or stop his goal.</p>
  <p class="said" role="status" class:empty={!going && !noAnswer && !form?.message}>{going ? SENDING : noAnswer || (form?.message ?? '')}</p>
  {#if noAnswer}<button type="button" class="lk-btn wide" onclick={() => void checkNow(say, invalidateAll)}>Check now</button>{/if}

  {#if data.share.cosignedAt}
    <p class="said">You co-signed this Plan.</p>
  {:else}
    <form method="POST" action="?/cosign" use:enhance={press}>
      <button type="submit" class="lk-btn wide">Co-sign</button>
    </form>
  {/if}

  {#if data.share.tweak}
    <p class="meta">You suggested: {data.share.tweak}</p>
  {:else}
    <form method="POST" action="?/tweak" use:enhance={send} class="tweak">
      <label for="n117-line">Suggest a tweak (one line)</label>
      <input id="n117-line" name="line" maxlength="300" required autocomplete="off" />
      <button type="submit" class="lk-btn ghost wide">Send the suggestion</button>
    </form>
  {/if}

  <p class="worry"><a href="/help" data-sveltekit-reload>I'm worried about him: open the help numbers</a></p>
  <p><a href="/grootman">Back to your men</a></p>
</main>
</LookPage>

<style>
  .empty { margin-block: calc(var(--rel-md) * -0.5); }
  .cs { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .cs > :not(.lk-card) { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(28px * var(--lk-a)) / 1.1 var(--lk-display); margin: 0; overflow-wrap: anywhere; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 8px; overflow-wrap: anywhere; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .cs p { overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .said { margin: 0; font-weight: 700; }
  .tweak { display: flex; flex-direction: column; gap: 8px; }
  .tweak label { font-weight: 700; }
  .tweak input { min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; }
  .worry a { display: flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
</style>
