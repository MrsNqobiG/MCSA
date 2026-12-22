<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // L350 — N33. Plain words, no kasi voice: this is a proof screen about his data. ⟦COPY-UNREVIEWED⟧
  let { data } = $props();
</script>

<svelte:head><title>Who has seen your record</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Who has seen your record</h1>
  <p class="lead">When a staff member's screen shows something of yours, it is written in our audit log, and it is listed here: their role, why, and when. Their name is never shown, and nor is anyone else's.</p>

  {#if !data.signedIn}
    <p class="empty">Sign in to see who has seen your record. <a href="/signin">Sign in</a></p>
  {:else if data.lines.length === 0}
    <p class="empty">No staff member has seen your record.</p>
  {:else}
    <ol class="lines">
      {#each data.lines as l, i (i)}
        <li class="line">
          <time datetime={l.at}>{l.when}</time>
          <p>{l.who} {l.purpose}.</p>
        </li>
      {/each}
    </ol>
  {/if}

  <p class="note" role="note">If another man asks staff something that involves you, that is not listed here, to protect him. The log cannot be changed after it is written: each entry is chained to the one before it. Reads of posts and profiles on staff queues are listed from 10 November 2026; reads of a help request are listed from the start.</p>
  <p><a href="/?screen=privacy">Back to your privacy settings</a></p>
</main>

<style>
  .lines { list-style: none; padding: 0; margin: 16px 0; }
  .line { padding: 12px 0; border-bottom: 1px solid var(--line); }
  .line time { display: block; font-size: 14px; color: var(--muted); }
  .line p { margin: 4px 0 0; }
  .empty, .note { margin: 16px 0; }
</style>
