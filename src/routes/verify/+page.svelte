<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import AppLink from '$lib/AppLink.svelte';
  // Verification staff surface: plain copy, no kasi voice. Shows what a verifier needs and nothing
  // a member could ever see. Every document link is an audited privileged read.
  let { data, form } = $props();
  const when = (at: string) => FMT_DATE_TIME.format(new Date(at));
  const kindLabel = (k: string) => (k === 'certificate' ? 'Professional certificate' : k === 'id_document' ? 'ID document' : k === 'renewal' ? 'Newer paper, sent after he was checked' : 'Proof of practice');
</script>

<svelte:head><title>Verify experts</title></svelte:head>

<HelpLink />
<PlainForms />

<LookPage>
<main class="native">
  <h1>Verify experts</h1>
  <p class="demo">Prototype. A person checks the documents and phones the council. Your decision and your note are logged. Documents are kept for accountability; how long is pending sign-off.</p>

  {#if data.names}<p class="body"><a class="names" href="/verify/names">{data.names === 1 ? 'One professional wants' : `${data.names} professionals want`} men to see a real name. Check it</a></p>{/if}
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.decided}<p class="ok" role="status">{form.decided === 'more_info' ? 'Asked. He leaves this list until he sends it in again.' : `Recorded: ${form.decided}. The expert's sessions were signed out; they sign in again to continue.`}</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if data.items.length === 0}<p class="empty">Nobody waiting.</p>{/if}
    {#if data.more}<p class="meta" data-more>These are the {data.items.length} who have waited longest. {data.more === 1 ? 'One more waits after them and shows' : `${data.more} more wait after them and show`} here as you answer these.</p>{/if}
    <ul class="items">
    {#each data.items as item (item.accountId)}
      <li class="item">
        <h2>{item.handle}{item.look ? ': he asked for a second look' : ''}</h2>
        {#if item.look?.words}<p class="body">He says: {item.look.words}</p>{/if}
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
          {#if item.documents.filter((d) => d.kind !== 'renewal').length < 3}<li class="meta">Only {item.documents.filter((d) => d.kind !== 'renewal').length} of 3 documents attached.</li>{/if}
        </ul>
        {#if item.stopped}<p class="body">He worked here before. {item.stopped.kind === 'lapsed' ? 'An admin stopped it because his registration had lapsed' : item.stopped.kind === 'paused' ? 'An admin paused it' : 'An admin ended it'} on {when(item.stopped.at)}: {item.stopped.reason} Look his registration up again before you say yes.</p>{/if}
        {#each item.before as b (b.at)}<p class="meta">{b.decision === 'declined' ? 'Declined' : b.decision === 'more_info' ? 'Asked for more' : 'Verified'} {when(b.at)}. {b.toHim ? `He was told: ${b.toHim} ` : ''}Note: {b.note}</p>{/each}
        {#if item.look?.mine}<p class="body">You said no the first time, so somebody else answers this.</p>
        {:else}<form method="POST" action="?/decide" class="decide">
          <input type="hidden" name="accountId" value={item.accountId} />
          <input type="hidden" name="seen" value={item.seen} />
          <label for="note-{item.accountId}">Your note (logged; he can read it in the copy of his data)</label>
          <input id="note-{item.accountId}" name="note" required maxlength="300" />
          <label for="him-{item.accountId}">What he reads, if something is missing or the answer is no</label>
          <input id="him-{item.accountId}" name="toHim" maxlength="300" />
          <div class="row">
            <button name="decision" value="more_info" class="ghost">Ask {item.handle} for more</button>
            <button name="decision" value="declined" class="ghost">Decline {item.handle}</button>
            <button name="decision" value="verified">Verify {item.handle}</button>
          </div>
        </form>{/if}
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
  .names { display: inline-flex; align-items: center; min-height: 48px; }
  .docs a { min-height: 48px; display: inline-flex; align-items: center; }
  .item h2 { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); overflow-wrap: break-word; }
  .reg { font-variant-numeric: tabular-nums; }
</style>
