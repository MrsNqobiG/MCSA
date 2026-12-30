<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  // GH2: the decision log. Plain copy, no kasi voice. Enforcement queue only — distress is a
  // different queue this page cannot see.
  let { data } = $props();
  const what = (k: string) => (k === 'post' ? 'A post' : k === 'shoutout' ? 'A shoutout' : k === 'member' ? 'A member profile' : 'A private message thread');
  const when = (iso: string) => new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' });
  const q = (extra: string) => `?why=${encodeURIComponent(data.why)}${data.room ? `&room=${encodeURIComponent(data.room)}` : ''}${extra}`;
</script>

<svelte:head><title>Decisions on reports</title></svelte:head>

<HelpLink />

<LookPage>
<main class="native">
  <h1>Decisions on reports</h1>
  <p class="demo">Prototype. Every report a moderator has decided, newest first: what was decided, by whom, when, and the note. Distress is handled elsewhere, by a different queue this page cannot see.</p>

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening the decision log? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open the decision log</button>
    </form>
  {:else if data.badCursor}
    <p class="err" role="alert">That page of decisions could not be found.</p>
    <p><a href={q('')}>Back to the newest decisions</a></p>
  {:else}
    <p class="demo" data-reason>Your reason: {data.why}. While you are on shift this log asks once. <a href="/moderate/decisions?ask">Give another reason</a></p>
    {#if data.rooms.length}
      <form method="GET" class="why">
        <input type="hidden" name="why" value={data.why} />
        <label for="room">Room</label>
        <select id="room" name="room"><option value="">Every room</option>{#each data.rooms as r (r.id)}<option value={r.id} selected={data.room === r.id}>{r.name}</option>{/each}</select>
        <button>Show</button>
      </form>
      {#if data.room}<p><a href={`?why=${encodeURIComponent(data.why)}`}>Clear filters</a></p>{/if}
    {/if}
    {#if data.items.length === 0}
      <p class="empty">{data.room ? 'No decisions in that room.' : 'No decisions yet.'}</p>
    {:else}
      <ul class="log">
        {#each data.items as d (d.id)}
          <li class="line" data-decision={d.decision}>
            <p><strong>{d.decision === 'removed' ? 'Removed' : 'Kept'}</strong>: {what(d.kind)}{#if d.room} in {d.room}{/if}{#if d.isDemo} (demo){/if}</p>
            <p>Decided by {d.decidedBy ?? 'a moderator whose account is gone'}, <time datetime={d.decidedAt}>{when(d.decidedAt)}</time></p>
            <p>{d.note ? `Note: ${d.note}` : 'No note.'}</p>
            {#if d.warned}<p>He was warned. It stayed up.</p>{/if}
            {#if d.pausedUntil}<p>Paused in that room until <time datetime={d.pausedUntil}>{when(d.pausedUntil)}</time>.</p>{/if}
            {#each d.secondLooks as l, i (i)}<p data-second-look={l.outcome}>Second look at the {l.about === 'timeout' ? 'pause' : l.about === 'warning' ? 'warning' : 'removal'}: {l.outcome === 'changed' ? 'changed' : 'kept'} by {l.by ?? 'a moderator whose account is gone'}, <time datetime={l.at}>{when(l.at)}</time>. Reason: {l.reason}</p>{/each}
            {#if d.reason}<p>Reason given when filed: {d.reason}</p>{/if}
            <p class="ref">Reported item: {d.ref}</p>
          </li>
        {/each}
      </ul>
    {/if}
    {#if data.next}<p><a href={q(`&before=${encodeURIComponent(data.next)}`)}>Older decisions</a></p>{/if}
    {#if data.paged}<p><a href={q('')}>Back to the newest decisions</a></p>{/if}
  {/if}
  <p><a href="/moderate">Back to the reports queue</a></p>
</main>
</LookPage>

<style>
  .demo a { text-decoration: underline; }
  .demo { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .why { display: grid; gap: 8px; min-width: 0; }
  .empty { color: var(--t-muted); }
  input, select { width: 100%; box-sizing: border-box; min-width: 0; }
  button { min-height: 48px; padding: 0 20px; border: 0; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(12px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
  .log { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .line { padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); min-width: 0; overflow-wrap: anywhere; }
  .line p { margin: 4px 0; }
  .ref { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
</style>
