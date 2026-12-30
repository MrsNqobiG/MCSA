<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  // L350 — N33. Plain words, no kasi voice: this is a proof screen about his data. ⟦COPY-UNREVIEWED⟧
  let { data } = $props();
</script>

<svelte:head><title>Who has seen your record</title><meta name="description" content="See which staff roles have opened something of yours on Men's Conference SA, why, and when." /></svelte:head>

<HelpLink />

<LookPage>
<main class="access" data-screen-code="N33" data-state={data.signedIn ? 'ok' : 'signed_out'}>
  <h1>Who has seen your record</h1>
  <p class="lead">When a staff member's screen shows something of yours, it is written in our audit log, and it is listed here: their role, why, and when. Their name is never shown, and nor is anyone else's.</p>

  {#if !data.signedIn}
    <p class="empty">Sign in to see who has seen your record. <a href="/signin">Sign in</a></p>
  {:else if data.lines.length === 0}
    <p class="empty">Nothing is listed yet.</p>
  {:else}
    <ol class="lines">
      {#each data.lines as l, i (i)}
        <li class="line" id="l-{i}">
          <time datetime={l.at}>{l.when}</time>
          <p>{l.who} {l.purpose}.</p>
        </li>
      {/each}
    </ol>
    {#if data.next}<p><a class="back" href="/privacy/access?pages={data.next}#l-{data.lines.length - 1}">Show older reads</a></p>{/if}
  {/if}

  <!-- F267 ⟦LAWYER-UNSIGNED⟧ said before it can happen; the draft for the consent words: docs/quality/signoff/lawyer-supervision.md -->
  <p class="note" role="note" data-supervision>When you write with a professional, he may ask another professional who supervises him for help. That person may then read what you two wrote. Your name is not shown to him, but your words may say who you are. It is listed here each time.</p>
  <p class="note" role="note">If another man asks staff something that involves you, that is not listed here, to protect him. The log cannot be changed after it is written: each entry is chained to the one before it. Reads of posts and profiles on staff queues are listed from 10 November 2026; reads of a help request are listed from the start.</p>
  <p><a class="back" href="/?screen=privacy" data-sveltekit-reload>Back to your privacy settings</a></p>
</main>
</LookPage>

<style>
  .access { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; }
  .lines { list-style: none; padding: 0; margin: 0; }
  .line { padding: 12px 0; border-bottom: 1px solid var(--t-line); display: flex; flex-direction: column; gap: 4px; }
  .line time { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .back, .empty a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
