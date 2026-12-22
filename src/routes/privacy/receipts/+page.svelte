<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // GH1 — N34 / ST-19. Plain words, no kasi voice: this is a proof screen about his data. ⟦COPY-UNREVIEWED⟧
  let { data } = $props();
</script>

<svelte:head><title>Your consent receipts</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Your consent receipts</h1>
  <p class="lead">Every time you said yes or no to something, we kept a record: what it was for, your answer, when, and the exact words you saw. A change never rubs out an earlier answer; it is added on top.</p>

  {#if !data.signedIn}
    <p class="empty">Sign in to see your consent receipts. <a href="/signin">Sign in</a></p>
  {:else if data.badCursor}
    <p class="empty" role="alert">That page of receipts could not be found. <a href="/privacy/receipts">Start from your newest receipt</a></p>
  {:else if data.items.length === 0}
    <p class="empty">You have no consent receipts.</p>
  {:else}
    <ol class="lines">
      {#each data.items as r, i (i)}
        <li class="line" data-purpose={r.purpose}>
          <time datetime={r.at}>{r.when}</time>
          <p><strong>{r.label}</strong>: {r.granted ? 'Yes' : 'No'}{r.oneOff ? ' (this one time)' : ''}</p>
          <details>
            <summary>The words you saw</summary>
            <p class="words">{r.words}</p>
            <p class="ver">Wording version {r.wordingVersion}</p>
          </details>
        </li>
      {/each}
    </ol>
    {#if data.next}
      <p><a class="more" href={`/privacy/receipts?before=${data.next}`}>Older receipts</a></p>
    {/if}
    {#if data.paged}
      <p><a class="more" href="/privacy/receipts">Back to your newest receipts</a></p>
    {/if}
  {/if}

  <p class="note" role="note">Saying no never stops the help numbers. <a href="/privacy/access">Who has seen your record</a></p>
</main>

<style>
  .lines { list-style: none; padding: 0; margin: 16px 0; }
  .line { padding: 12px 0; border-bottom: 1px solid var(--line); }
  .line time { display: block; font-size: 14px; color: var(--muted); }
  .line p { margin: 4px 0 0; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
  .words { white-space: pre-line; }
  .ver { font-size: 14px; color: var(--muted); }
  .more { min-height: 48px; display: inline-flex; align-items: center; }
  .empty, .note { margin: 16px 0; }
</style>
