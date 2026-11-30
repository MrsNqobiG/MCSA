<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Moderator surface: plain copy, no kasi voice. This is the ENFORCEMENT queue only — reports
  // men filed. Distress disclosures are on /review and cannot appear here.
  let { data, form } = $props();
  const what = (k: string) => (k === 'post' ? 'a post' : k === 'member' ? 'a member profile' : 'a private message thread');
  // L75: plain words for why the assistant was not used (⟦COPY-UNREVIEWED⟧)
  const SKIP: Record<string, string> = {
    not_a_post: 'AI is only used on reported posts.',
    post_gone: 'The post is no longer available.',
    synthetic_only: 'AI is in test mode: it only looks at demo content until legal sign-off.',
    possible_distress: 'AI not used: the post may be about distress. A person reviews this one.'
  };
  const DECISION: Record<string, string> = { removed: 'remove the post', kept: 'keep the post' };
  // L621 (operator walkthrough, 11 Nov): a decision kept the queue's logged reason only on ?/suggest; every form now keeps it, so
  // the queue and its confirmation come back instead of asking "why" again
  const act = (name: string) => `?why=${encodeURIComponent(data.why)}&/${name}`;
</script>

<svelte:head><title>Reports queue</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Reports queue</h1>
  <p class="demo">Prototype. Reports men filed with the Report button. A room moderator reads reports, not the room. Distress is handled elsewhere, by a different queue this page cannot see.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.decided}<p class="ok" role="status">Recorded: {form.decided}.</p>{/if}
  {#if form?.rally}<p class="ok" role="status">Rally {form.rally === 'opened' ? 'opened — words are open on that post' : 'kept to stickers'}.</p>{/if}
  {#if form?.word}<p class="ok" role="status">Word shown.</p>{/if}
  {#if form?.fireside}<p class="ok" role="status">Fireside request {form.fireside === 'approved' ? 'approved: the room is open, held by the moderator you named' : 'declined: he can read your note'}.</p>{/if}
  {#if form?.rules}<p class="ok" role="status">Rules saved.</p>{/if}
  {#if form?.pinned}<p class="ok" role="status">Pinned.</p>{/if}
  {#if form?.unpinned}<p class="ok" role="status">Unpinned.</p>{/if}
  {#if form?.ritual}<p class="ok" role="status">Weekly Fireside saved.</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    <!-- L613 (N7): "Start a Fireside" requests. A person decides; an approval names the moderator who holds the room (Δ077).
         Names are life-and-interest words, never diagnosis (Δ138): that is your call, not the app's. -->
    <h2 class="section">Fireside requests</h2>
    {#if data.requests.length === 0}<p class="empty">No Fireside requests.</p>{/if}
    {#each data.requests as fr (fr.id)}
      <article class="item">
        <h3>{fr.name} · asked by {fr.handle} · {fr.language}</h3>
        <p class="body">{fr.purpose}</p>
        <p class="demo">Life-and-interest words, never a diagnosis. If the name needs work, decline with a note that says so.</p>
        <form method="POST" action={act('fireside')} class="decide">
          <input type="hidden" name="id" value={fr.id} />
          <label>Moderator who will hold it (handle) <input name="moderator" maxlength="24" autocomplete="off" /></label>
          <label>Note he will read <input name="note" maxlength="300" required /></label>
          <label>If approved: the line men will see under the room's name (his purpose above stays private) <input name="description" maxlength="300" /></label>
          <div class="row">
            <button name="decision" value="approved">Approve and open {fr.name}</button>
            <button name="decision" value="declined" class="ghost">Decline {fr.name}</button>
          </div>
        </form>
      </article>
    {/each}
    {#if data.held.length}
      <!-- L613 (MJ-04, N11): the rooms you hold: rules, pins, the weekly Fireside -->
      <h2 class="section">Rooms you hold</h2>
      {#each data.held as room (room.id)}
        <article class="item">
          <h3>{room.name}</h3>
          <form method="POST" action={act('rules')} class="decide">
            <input type="hidden" name="roomId" value={room.id} />
            <label>Rules, one per line <textarea name="rules" rows="4">{room.rules.join('\n')}</textarea></label>
            <button>Save rules for {room.name}</button>
          </form>
          <h4>Pins</h4>
          {#if room.pins.length === 0}<p class="empty">Nothing pinned.</p>{/if}
          {#each room.pins as p (p.id)}
            <form method="POST" action={act('unpin')} class="row">
              <input type="hidden" name="id" value={p.id} />
              <span class="body">{p.title}</span>
              <button class="ghost">Unpin "{p.title}"</button>
            </form>
          {/each}
          <form method="POST" action={act('pin')} class="decide">
            <input type="hidden" name="roomId" value={room.id} />
            <label>Pin a resource: title <input name="title" maxlength="120" required /></label>
            <label>Link (optional, https://) <input name="url" maxlength="500" inputmode="url" /></label>
            <button>Pin to {room.name}</button>
          </form>
          <h4>Weekly Fireside</h4>
          {#if room.weekly}<p class="body">{room.weekly.day} {room.weekly.time} · {room.weekly.state === 'live' ? 'live now' : room.weekly.state === 'no_moderator' ? 'waits for its moderator' : room.weekly.state}</p>{/if}
          <form method="POST" action={act('ritual')} class="decide">
            <input type="hidden" name="roomId" value={room.id} />
            <label>Day <select name="weekday">{#each ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as d, i (d)}<option value={i} selected={room.weekly?.day === d}>{d}</option>{/each}</select></label>
            <label>Time (South African time, HH:MM) <input name="time" pattern="[0-2][0-9]:[0-5][0-9]" value={room.weekly?.time ?? '19:00'} required /></label>
            <label>Opening question 1 <input name="q1" maxlength="160" value={room.weekly?.questions[0] ?? ''} required /></label>
            <label>Opening question 2 <input name="q2" maxlength="160" value={room.weekly?.questions[1] ?? ''} required /></label>
            <label>Opening question 3 <input name="q3" maxlength="160" value={room.weekly?.questions[2] ?? ''} required /></label>
            <button>Save the weekly Fireside for {room.name}</button>
          </form>
        </article>
      {/each}
    {/if}
    <!-- M5.3: the design's D2 queue for real — rally requests (Open words / Keep it to stickers) -->
    <h2 class="section">Rally requests</h2>
    {#if data.rallies.length === 0}<p class="empty">No rally requests.</p>{/if}
    {#each data.rallies as rq (rq.id)}
      <article class="item rally">
        <h3>{rq.handle} · {rq.room} · {rq.asked} {rq.asked === 1 ? 'man' : 'majita'} asked{rq.byAuthor ? ' (including him)' : ''}</h3>
        <p class="body">{rq.body}</p>
        <form method="POST" action={act('rally')} class="row">
          <input type="hidden" name="postId" value={rq.id} />
          <button name="decision" value="opened">Open words for {rq.handle}</button>
          <button name="decision" value="declined" class="ghost">Keep {rq.handle}'s to stickers</button>
        </form>
      </article>
    {/each}
    <h2 class="section">Rally words in review</h2>
    <p class="demo">A peer's word on an open rally shows as "In review" until you have seen it. You can only show it here; a report is how a word is removed.</p>
    {#if data.words.length === 0}<p class="empty">No words waiting.</p>{/if}
    {#each data.words as w (w.id)}
      <article class="item">
        <h3>{w.handle} on "{w.postExcerpt}"</h3>
        <p class="body">{w.body}</p>
        <form method="POST" action={act('word')} class="row">
          <input type="hidden" name="id" value={w.id} />
          <button>Show {w.handle}'s word</button>
        </form>
      </article>
    {/each}
    <h2 class="section">Reports</h2>
    {#if data.items.length === 0}<p class="empty">Nothing waiting.</p>{/if}
    {#each data.items as item (item.id)}
      <article class="item">
        <h2 id="report-{item.id}">Report about {what(item.kind)}{item.isDemo ? ' (demo content)' : ''}</h2>
        <p class="meta">Filed {new Date(item.createdAt).toLocaleString()}{item.roomId ? ` · room ${item.roomId}` : ''}</p>
        {#if item.target}
          <p class="body">{item.target.body}</p>
          <p class="meta">Posted by {item.target.handle}</p>
        {:else if item.kind === 'post'}
          <p class="body muted">(post no longer available)</p>
        {:else}
          <p class="body muted">Target: {item.ref}</p>
        {/if}
        {#if item.reason}<p class="reason">Reporter wrote: {item.reason}</p>{/if}
        {#if data.ai && item.kind === 'post'}
          {@const s = data.suggestions[item.id]}
          <!-- L75: advice from an AI model, labelled as such; the decision below is the moderator's -->
          <section class="ai" aria-labelledby="ai-{item.id} report-{item.id}"><!-- J6/J7: each landmark named by its own visible words ("AI suggestion" + the report's heading), so two are never alike -->
            <span id="ai-{item.id}" class="sr-only">AI suggestion for:</span>
            {#if !s}
              <!-- keeps his logged reason in the address, so the queue comes back after the request -->
              <form method="POST" action={`?why=${encodeURIComponent(data.why)}&/suggest`}>
                <input type="hidden" name="id" value={item.id} />
                <button class="ghost" data-ai-suggest>Ask for an AI suggestion</button>
              </form>
            {:else if s.status === 'suggested'}
              <p class="ai-label"><strong>AI suggestion — check it. You decide.</strong></p>
              <p>It reads this as: <strong>{s.category}</strong>. It would {s.suggestedDecision ? DECISION[s.suggestedDecision] : 'not suggest either way'}.</p>
              <p>Its reason: {s.reason}</p>
              {#if s.draftNote}<p>Draft note (edit it or write your own): <q>{s.draftNote}</q></p>{/if}
            {:else if s.status === 'skipped'}
              <p class="ai-label">{SKIP[s.skipReason ?? ''] ?? 'AI not used.'}</p>
            {:else}
              <p class="ai-label">No AI suggestion: the service did not answer. Decide as usual.</p>
            {/if}
          </section>
        {/if}
        <form method="POST" action={act('decide')} class="decide">
          <input type="hidden" name="id" value={item.id} />
          <label for="note-{item.id}">Your note (logged with your decision)</label>
          <input id="note-{item.id}" name="note" required maxlength="300" />
          <div class="row">
            <button name="decision" value="kept" class="ghost">Keep</button>
            <button name="decision" value="removed">Remove{item.kind === 'post' ? ' post' : ''}</button>
          </div>
        </form>
      </article>
    {/each}
  {/if}
  <AppLink />
</main>

<style>
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 16px; margin: 0; }
  h2.section { font-size: 18px; margin: 8px 0 0; }
  h3 { font-size: 15px; margin: 0; overflow-wrap: anywhere; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .why, .decide { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  label { font-size: 14px; color: var(--muted); display: flex; flex-direction: column; gap: 6px; }
  /* L621: the rules box spans the card and reads in the page's own font */
  textarea, select { width: 100%; box-sizing: border-box; min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 10px 12px; font: inherit; font-size: 16px; line-height: 1.4; }
  textarea { min-height: 140px; resize: vertical; }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; min-width: 0; width: 100%; box-sizing: border-box; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  button.ghost { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .empty, .muted { color: var(--muted); }
  .item { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .meta, .reason { margin: 0; font-size: 12.5px; color: var(--muted); overflow-wrap: anywhere; }
  .body { margin: 0; font-size: 16px; overflow-wrap: anywhere; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; margin: 0; }
  .ok { color: var(--muted); margin: 0; }
  .ai { border: 1px solid var(--wash); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .ai p { margin: 0; font-size: 14px; }
  .ai-label { color: var(--ink); }
</style>
