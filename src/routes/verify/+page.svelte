<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Verification staff surface: plain copy, no kasi voice. Shows what a verifier needs and nothing
  // a member could ever see. Every document link is an audited privileged read.
  let { data, form } = $props();
  const kindLabel = (k: string) => (k === 'certificate' ? 'Professional certificate' : k === 'id_document' ? 'ID document' : 'Proof of practice');
</script>

<svelte:head><title>Verify experts</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Verify experts</h1>
  <p class="demo">Prototype. A person checks the documents and phones the council. Your decision and your note are logged. Documents are kept for accountability; how long is pending sign-off.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.decided}<p class="ok" role="status">Recorded: {form.decided}. The expert's sessions were signed out; they sign in again to continue.</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if data.items.length === 0}<p class="empty">Nobody waiting.</p>{/if}
    <ul class="items">
    {#each data.items as item (item.accountId)}
      <li class="item">
        <h2>{item.handle}{item.status === 'declined' ? ' (resubmitted after a decline)' : ''}</h2>
        <p class="meta">Submitted {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : '—'}</p>
        <p class="body">{item.profession} · {item.years} years · {item.languages.join(', ') || 'no languages listed'}</p>
        {#if !item.hasRegistration}
          <p class="body">No registration number given.</p>
        {:else if form?.revealed?.accountId === item.accountId}
          <p class="body">Registration number given: <span class="reg">{form?.revealed?.registration}</span> — phone the council, not a website. (This read is logged.)</p>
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

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 16px; margin: 0; overflow-wrap: anywhere; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .why, .decide { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  label { font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; min-width: 0; width: 100%; box-sizing: border-box; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  button.ghost { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .empty { color: var(--muted); }
  .items, .docs { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  .docs { gap: 6px; }
  .docs a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; }
  .item { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .meta { margin: 0; font-size: 12.5px; color: var(--muted); overflow-wrap: anywhere; }
  .body { margin: 0; font-size: 15px; overflow-wrap: anywhere; }
  .reg { font-variant-numeric: tabular-nums; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; margin: 0; }
  .ok { color: var(--muted); margin: 0; }
</style>
