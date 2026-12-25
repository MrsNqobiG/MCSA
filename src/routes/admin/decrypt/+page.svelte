<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  // L352 — AD-18. Staff surface: plain words. Counts only; the lines in quotes are the 4 Sep design's own.
  let { data, form } = $props();
  const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', timeStyle: 'short' });
  const when = (iso: string) => FMT.format(new Date(iso));
  const m = $derived(data.monitor);
</script>

<svelte:head><title>Decryption monitor</title></svelte:head>

<HelpLink />
<PlainForms />

<main class="native">
  <h1>Decryption monitor</h1>
  <p class="lead">One field at a time is care. Many at once is something else.</p>
  <p>Single-field reads during normal work are allowed and logged. Past the rate the auditor sets, the account is held and a human reviews it. Bulk decryption is never silent.</p>
  <p class="note" role="note">Rate threshold still to be set by the auditor. Until then this build holds an account past {m.perWindow} help requests read in {Math.round(m.windowSeconds / 60)} minutes (the monitor's existing per-account ceiling).</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.released}<p class="ok" role="status">Released. Your reason is logged.</p>{/if}

  <h2>Held for review</h2>
  {#if m.held.length === 0}
    <p class="empty">Nothing held.</p>
  {:else}
    <ul class="rows">
      {#each m.held as h (h.holdId)}
        <li class="held">
          <p><strong>{h.staffRef}</strong>: held at {when(h.heldAt)} after {h.readsInWindow} reads in the window.</p>
          <form method="POST" action="?/release" class="release">
            <input type="hidden" name="holdId" value={h.holdId} />
            <label for="note-{h.holdId}">Why are you releasing {h.staffRef}? (logged)</label>
            <input id="note-{h.holdId}" name="note" required maxlength="300" />
            <button>Release {h.staffRef}</button>
          </form>
        </li>
      {/each}
    </ul>
  {/if}

  <h2>Live: help requests read today</h2>
  {#if m.today.length === 0}
    <p class="empty">No help request has been read today.</p>
  {:else}
    <ul class="rows">
      {#each m.today as r, i (i)}
        <li class="today"><strong>{r.staffRef}</strong>: {r.reads} {r.reads === 1 ? 'read' : 'reads'}, last at {when(r.lastAt)}, {r.state === 'held' ? 'held' : 'logged'}.</li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 12px 0; }
  .rows li { padding: 10px 0; border-bottom: 1px solid var(--line); }
  .release { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
  .note, .empty { margin: 12px 0; }
</style>
