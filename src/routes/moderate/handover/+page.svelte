<!-- MD-18 "Shift handover" (L1151): notes to read, what still waits, a note to leave. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  let note = $state(untrack(() => (form && 'typed' in form ? form.typed : '') ?? '')); // bound: words typed before the page's script is ready are kept
  const w = $derived(data.waiting);
  const others = $derived(data.notes.filter((n) => !n.mine)), mine = $derived(data.notes.filter((n) => n.mine));
  const lines = $derived([[w.reports, 'report', 'reports'], [w.rallies, "rally waiting for a man's yes", "rallies waiting for a man's yes"], [w.requests, 'Fireside request', 'Fireside requests']] as [number, string, string][]);
</script>

<svelte:head><title>Shift handover · Moderation</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-18">
    <h1>Shift handover</h1>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    {#if form && 'left' in form}<p class="said" role="status">Saved. The next moderator sees it on this page.</p>{/if}
    {#if form && 'cleared' in form}<p class="said" role="status">{form.cleared === 'read' ? 'Marked as read, and deleted.' : 'Taken back. Nobody else will see it.'}</p>{/if}
    <section>
      <h2>For you</h2>
      {#each others as n (n.id)}
        <article class="lk-card note">
          <p class="small">Left on {n.at}</p>
          <p class="words">{n.body}</p>
          <form method="POST" action="?/clear"><input type="hidden" name="id" value={n.id} /><button class="lk-btn ghost wide">I've read it</button></form>
        </article>
      {:else}<p>No note from an earlier shift.</p>{/each}
    </section>
    <section>
      <h2>Before you go</h2>
      {#each w.open as room (room)}<p><strong>The weekly Fireside in {room} is still open, and you opened it.</strong> Close it first, on the <a href="/moderate" data-sveltekit-reload>reports page</a>.</p>{/each}
      <ul>{#each lines as [n, one, many] (one)}<li><strong>{n}</strong> {n === 1 ? one : many}</li>{/each}</ul>
      <p>None of these are held in your name, so whoever is on next can take them.</p>
    </section>
    <section>
      <h2>Leave a note</h2>
      <form method="POST" action="?/leave">
        <label for="note">For the next moderator</label>
        <p class="small" id="note-help">500 letters or fewer. No man's name, and nothing about his health. It is deleted once someone reads it.</p>
        <textarea id="note" name="note" rows="4" maxlength="500" required aria-describedby="note-help" bind:value={note}></textarea>
        <button class="lk-btn wide">Leave this note</button>
      </form>
      {#each mine as n (n.id)}
        <div class="mine">
          <p class="small">Your note from {n.at}. Nobody has read it yet.</p>
          <p class="words">{n.body}</p>
          <form method="POST" action="?/clear"><input type="hidden" name="id" value={n.id} /><button class="lk-btn ghost wide">Take it back</button></form>
        </div>
      {/each}
    </section>
    <p class="small">Leaving a note doesn't sign you out.</p>
    <p><a class="back" href="/moderate" data-sveltekit-reload>Reports</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  section { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .note { margin: 0; padding: 18px 20px; display: grid; gap: 10px; }
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .mine { display: grid; gap: 8px; margin-top: 10px; padding-top: 14px; border-top: 1px solid var(--lk-hair); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 10px 0; border-top: 1px solid var(--lk-hair); }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; min-height: 110px; padding: 12px 14px; resize: vertical; font: inherit; }
  .said { font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
