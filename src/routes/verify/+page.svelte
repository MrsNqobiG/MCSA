<script lang="ts">
  import { onMount } from 'svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Verification staff surface: plain copy, no kasi voice. Shows what a verifier needs and nothing
  // a member could ever see. Every document link is an audited privileged read.
  let { data, form } = $props();
  onMount(() => document.getElementById('verify-said')?.focus()); // there from the start: a screen reader would not say it
  const kindLabel = (k: string) => (k === 'certificate' ? 'Professional certificate' : k === 'id_document' ? 'ID document' : 'Proof of practice');
</script>

<svelte:head><title>Verify experts</title></svelte:head>

<HelpLink />

<LookPage>
<main class="native">
  <h1>Verify experts</h1>
  <p class="demo">Prototype. A person checks the documents and phones the council. Your decision and your note are logged. Documents are kept for accountability; how long is pending sign-off.</p>

  {#if form?.message}<p id="verify-said" class="err" role="alert" tabindex="-1">{form.message}</p>{/if}
  {#if form?.decided}<p id="verify-said" class="ok" role="status" tabindex="-1">Recorded: {form.decided}. The expert's sessions were signed out; they sign in again to continue.</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if data.items.length === 0}<p class="empty">Nobody waiting.</p>{/if}
    {#if data.total > data.items.length}<p>Showing {data.items.length} of {data.total}. Those still waiting come first, then those declined before.</p>{/if}
    <ul class="items">
    {#each data.items as item (item.accountId)}
      <li class="item">
        <h2>{item.handle}{item.status === 'declined' ? ' (declined, has not applied again)' : ''}</h2>
        <p class="meta">Submitted {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : '—'}</p>
        <p class="body">{item.profession} · {item.years} years · {item.languages.join(', ') || 'no languages listed'}</p>
        {#if !item.hasRegistration}
          <p class="body">No registration number given.</p>
        {:else if form?.revealed?.accountId === item.accountId}
          <p class="body" id="verify-said" tabindex="-1">Registration number given by {item.handle}: <span class="reg">{form?.revealed?.registration}</span> — phone the council, not a website. (This read is logged.)</p>
        {:else}
          <!-- L362: one number at a time, on request, logged with the queue's reason; never all of them on opening the queue -->
          <form method="POST" action={`?/reveal&why=${encodeURIComponent(data.why)}`} class="reveal">
            <input type="hidden" name="accountId" value={item.accountId} />
            <input type="hidden" name="why" value={data.why} />
            <button class="ghost">Show registration number for {item.handle}</button>
          </form>
        {/if}
        <ul class="docs">
          {#each item.documents as d (d.id)}
            <li><a href={`/api/verify/credentials/${d.id}`} target="_blank" rel="noopener noreferrer">{kindLabel(d.kind)}</a> <span class="meta">({d.mime.replace('application/', '').replace('image/', '')}, {Math.round(d.bytes / 1024)} KB)</span></li>
          {/each}
          {#if item.documents.length < 3}<li class="meta">Only {item.documents.length} of 3 documents attached.</li>{/if}
        </ul>
        <form method="POST" action="?/decide" class="decide">
          <input type="hidden" name="accountId" value={item.accountId} />
          <label for="note-{item.accountId}">Your note (logged with your decision)</label>
          <input id="note-{item.accountId}" name="note" required maxlength="300" />
          <div class="row">
            <button name="decision" value="declined" class="ghost">Decline {item.handle}</button>
            <button name="decision" value="verified">Verify {item.handle}</button>
          </div>
        </form>
      </li>
    {/each}
    </ul>
  {/if}
  <AppLink />
</main>
</LookPage>

<style>
  /* U2d: the look comes from the shared page shell (look.css .lk-page); here only this page's own parts */
  .demo { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .why, .decide { display: grid; gap: 8px; min-width: 0; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .empty, .muted, .ok { color: var(--t-muted); }
  .ok { margin: 0; }
  .item { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: grid; gap: 10px; min-width: 0; }
  .meta, .reason { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); overflow-wrap: break-word; }
  .body { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: break-word; }
  button { min-height: 48px; padding: 0 20px; border: 0; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(12px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
  button.ghost { background: var(--t-wash); color: var(--t-text); }
  input, textarea, select { width: 100%; box-sizing: border-box; min-width: 0; }
  .items, .docs { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
  .docs { gap: 6px; }
  .docs a { min-height: 48px; display: inline-flex; align-items: center; }
  .item h2 { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); overflow-wrap: break-word; }
  .reg { font-variant-numeric: tabular-nums; }
</style>
