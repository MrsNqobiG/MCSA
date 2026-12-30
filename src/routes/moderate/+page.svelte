<script lang="ts">
  import { untrack } from 'svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import NoticePreview from '$lib/look/NoticePreview.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Moderator surface: plain copy, no kasi voice. This is the ENFORCEMENT queue only — reports
  // men filed. Distress disclosures are on /review and cannot appear here.
  let { data, form } = $props();
  // bound, not written between the tags: words typed before the page's script is ready are kept (CI, mobile Safari: the starting rules came back over his); the inputs below use defaultValue for the same reason
  let rules = $state<Record<string, string>>(untrack(() => Object.fromEntries(data.held.map((r) => [r.id, r.rules.join('\n')]))));
  const lines = (id: string) => (rules[id] ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  const what = (k: string) => (k === 'post' ? 'a post' : k === 'member' ? 'a member profile' : k === 'shoutout' ? 'a shoutout' : 'a private message thread');
  // L75: plain words for why the assistant was not used (⟦COPY-UNREVIEWED⟧)
  const SKIP: Record<string, string> = {
    not_a_post: 'AI is only used on reported posts.',
    post_gone: 'The post is no longer available.',
    synthetic_only: 'AI is in test mode: it only looks at demo content until legal sign-off.',
    possible_distress: 'AI not used: the post may be about distress. A person reviews this one.'
  };
  const DECISION: Record<string, string> = { removed: 'remove the post', kept: 'keep the post' };
  import mod from '../../../config/moderation.v0.json';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import { whenSA } from '$lib/notices-client';
  const span = (h: number) => (h < 48 ? `${h} hours` : `${h / 24} days`);
  // L621 (operator walkthrough, 11 Nov): a decision kept the queue's logged reason only on ?/suggest; every form now keeps it, so
  // the queue and its confirmation come back instead of asking "why" again
  const act = (name: string) => `?why=${encodeURIComponent(data.why)}&/${name}`;
</script>

<svelte:head><title>Reports queue</title></svelte:head>

<HelpLink />
<PlainForms />

<LookPage>
<main class="native">
  <h1>Reports queue</h1>
  <p class="demo">Prototype. Reports men filed with the Report button. A room moderator reads reports, not the room. Distress is handled elsewhere, by a different queue this page cannot see.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.decided}<p class="ok" role="status">Recorded: {form.decided}.</p>{/if}
  {#if form?.gaveBack}<p class="ok" role="status">You gave it back. Another moderator can take it.</p>{/if}
  {#if form?.look}<p class="ok" role="status">{form.look === 'changed' ? 'Decision changed. He is told, with your reason.' : 'Decision kept. He is told, with your reason.'}</p>{/if}
  {#if form?.rally}<p class="ok" role="status">Rally {form.rally === 'opened' ? 'opened — words are open on that post' : 'kept to stickers'}.</p>{/if}
  {#if form?.word}<p class="ok" role="status">Word shown.</p>{/if}
  {#if form?.crew}<p class="ok" role="status">{form.crew === 'yes' ? 'The crew is open and you hold it.' : form.crew === 'held' ? 'You hold that crew now.' : form.crew === 'offered' ? 'Offered. He decides.' : form.crew === 'name_yes' ? 'Crews can use that name.' : form.crew === 'name_no' ? 'That name is out. Any man who has it now gets another one.' : 'Declined. He can read your reason.'}</p>{/if}
  {#if form?.fireside}<p class="ok" role="status">{form.fireside === 'changes' ? 'Changes asked for: he can read your note, and it comes back here when he sends it again' : form.fireside === 'approved' ? 'Fireside request approved: the room is open, held by the moderator you named' : 'Fireside request declined: he can read your note'}.</p>{/if}
  {#if form?.autoRules}<p class="ok" role="status">Saved. It holds from the next post on. {form.autoRules}</p>{/if}
  {#if form?.rules}<p class="ok" role="status">Rules saved.</p>{/if}
  {#if form?.pinned}<p class="ok" role="status">Pinned.</p>{/if}
  {#if form?.pinMoved}<p class="ok" role="status">Moved up. Men see the pins in this order.</p>{/if}
  {#if form?.unpinned}<p class="ok" role="status">Unpinned.</p>{/if}
  {#if form?.weekly}<p class="ok" role="status">The weekly Fireside is {form.weekly === 'open' ? 'open for an hour. Stay with them' : 'closed'}.</p>{/if}
  {#if form?.ritual}<p class="ok" role="status">Weekly Fireside saved.</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    <p class="demo" data-reason>Your reason: {data.why}. While you are on shift this queue asks once. <a href="/moderate?ask">Give another reason</a></p>
    <p><a class="more" href="/moderate/held?why={encodeURIComponent(data.why)}">Posts waiting for a person: {data.waitingPosts}</a></p>
    {#if data.bursts}<p><a class="more" href="/moderate/burst?why={encodeURIComponent(data.why)}">Many posts that say almost the same: {data.bursts}</a></p>{/if}
    <!-- F7 (N88, MJ-21): new crews, and men who asked to be moved out of a crew you hold -->
    <h2 class="section">New crews</h2>
    {#if data.crews.length === 0}<p class="empty">No new crews.</p>{/if}
    {#each data.crews as q (q.id)}
      <article class="item crew">
        <h3>{q.name} · asked by {q.handle}</h3>
        <p class="body">{q.theme} · {q.language} · {q.time}{q.province ? ` · ${q.province}` : ''}</p>
        {#if q.extraLine}<p class="body">His line for the charter: {q.extraLine}</p>{/if}
        <p class="meta">If you hold it, you guide it for now. You see what is reported, not the chat.</p>
        <form method="POST" action={act('crew')} class="decide">
          <input type="hidden" name="id" value={q.id} />
          <label>Reason he will read, for a no <input name="reason" maxlength="300" /></label>
          <div class="row"><button name="decision" value="yes">Hold {q.name}</button><button name="decision" value="no" class="ghost">Decline {q.name}</button></div>
        </form>
      </article>
    {/each}
    {#each data.crewsAlone as w (w.id)}
      <article class="item">
        <p>{w.name} has no moderator, so nobody new can join.</p>
        <form method="POST" action={act('crewHold')}><input type="hidden" name="id" value={w.id} /><button>Take over {w.name}</button></form>
      </article>
    {/each}
    {#each data.moves as m (m.id + m.handle)}
      <article class="item move">
        <p>{m.handle} would like to move out of {m.name}. Nobody in the crew knows.</p>
        <form method="POST" action={act('crewMove')} class="decide">
          <input type="hidden" name="id" value={m.id} /><input type="hidden" name="handle" value={m.handle} />
          <label>Offer him <select name="to" required><option value="">Pick a crew</option>{#each data.crewPlaces.filter((p) => p.id !== m.id) as p (p.id)}<option value={p.id}>{p.label}</option>{/each}</select></label>
          <div class="row"><button>Offer it to {m.handle}</button></div>
        </form>
      </article>
    {/each}
    {#if data.names.length}
      <h3>Names for the crew awards</h3>
      <p class="meta">Read each one. No jokes about bodies, money, race, faith or mental health. Awards start when three names are in use.</p>
      {#each data.names as n (n.name)}
        <form method="POST" action={act('awardName')} class="item award-name">
          <input type="hidden" name="name" value={n.name} /><p>{n.name} <strong>{n.ok === null ? 'Not read yet' : n.ok ? 'In use' : 'Left out'}</strong></p>
          <div class="row"><button name="decision" value="yes" aria-label="Use it: {n.name}">Use it</button><button name="decision" value="no" class="ghost" aria-label="Leave it out: {n.name}">Leave it out</button></div>
        </form>
      {/each}
    {/if}
    {#if data.waits.length}
      <h3>Men waiting for a crew</h3>
      <ul>{#each data.waits as w (w.theme + w.language + w.time)}<li>{w.n} for {w.theme}, {w.language}, {w.time}</li>{/each}</ul>
    {/if}
    <p><a href="/moderate/edits?why={encodeURIComponent(data.why)}">Professionals who ask for earlier versions: {data.editAsks}</a></p>
    <p><a href="/moderate/man">Look up one man</a></p>
    <p><a href="/moderate/bans">Bans</a></p>
    <p><a href="/moderate/outside">Outside help: when the law may need a report</a></p>
    <p><a href="/moderate/huddle">Moderators' huddle</a></p>
    <p><a href="/moderate/decisions">Decisions on reports (the log)</a></p>
    <p><a href="/staff/shift">Your shift: start, end, and what is waiting</a></p>
    <p><a href="/staff/rota">Your planned shifts</a></p>
    <p><a href="/staff/record">My record: what is written down about your work</a></p>
    <!-- L613 (N7): "Start a Fireside" requests. A person decides; an approval names the moderator who holds the room (Δ077).
         Names are life-and-interest words, never diagnosis (Δ138): that is your call, not the app's. -->
    <h2 class="section">Fireside requests</h2>
    {#if data.requests.length === 0}<p class="empty">No Fireside requests.</p>{/if}
    {#each data.requests as fr (fr.id)}
      <article class="item">
        <h3>{fr.name} · asked by {fr.handle} · {fr.language}</h3>
        <p class="body">{fr.purpose}</p>
        <p class="demo">Life-and-interest words, never a diagnosis. If the name or the words need work, ask for changes and say what in the note. No moderator free to hold it? Leave it here until there is one.</p>
        {#if fr.asked}<p>You asked for: {fr.asked}</p>{/if}
        <form method="POST" action={act('fireside')} class="decide">
          <input type="hidden" name="id" value={fr.id} />
          <label>Moderator who will hold it (handle) <input name="moderator" maxlength="24" autocomplete="off" /></label>
          <label>Note he will read <input name="note" maxlength="300" required /></label>
          <label>If approved: the line men will see under the room's name (his purpose above stays private) <input name="description" maxlength="300" /></label>
          <div class="row">
            <button name="decision" value="approved">Approve and open {fr.name}</button>
            <button name="decision" value="changes" class="ghost">Ask for changes to {fr.name}</button>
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
            <label>Rules, one per line <textarea name="rules" rows="4" bind:value={rules[room.id]}></textarea></label>
            <!-- F255: what men read, as he types; the lines' order is the rules' order -->
            <details data-preview><summary>See it as men read it</summary>
              {#if lines(room.id).length}<ol>{#each lines(room.id) as l, i (i)}<li>{l}</li>{/each}</ol>{/if}
              <p>{lines(room.id).length ? 'The house rules always stand under these.' : 'No rules of its own: men read the house rules only.'}</p></details>
            {#if lines(room.id).length > 10 || lines(room.id).some((l) => l.length > 200)}<p class="err">Up to 10 rules of 200 letters each. It will not save like this.</p>{/if}
            <button>Save rules for {room.name}</button>
          </form>
          <h4>What waits for a person</h4>
          <!-- F196 (MD-04): fixed rules, never AI; a post they catch goes to /moderate/held -->
          <form method="POST" action={act('autoRules')} class="decide">
            <input type="hidden" name="roomId" value={room.id} />
            <p>These are fixed rules, not AI. They only make a post wait. They never remove it, and they never touch Help.</p>
            <label class="tick"><input type="checkbox" name="links" value="yes" defaultChecked={room.auto.links} /> Hold posts with a web link</label>
            <label>Hold posts with these phrases, one per line <textarea name="words" rows="3" defaultValue={room.auto.words.join('\n')}></textarea></label>
            <button>Save what waits in {room.name}</button>
          </form>
          <h4>Pins</h4>
          {#if room.pins.length === 0}<p class="empty">Nothing pinned.</p>{/if}
          {#each room.pins as p, i (p.id)}
            <form method="POST" action={act('unpin')} class="row">
              <input type="hidden" name="id" value={p.id} />
              <span class="body">{p.title}</span>
              {#if i}<button class="ghost" formaction={act('pinUp')}>Move "{p.title}" up</button>{/if}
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
          {#if room.weekly?.state === 'live' || (room.mine && room.weekly?.state === 'no_moderator')}
            <form method="POST" action={act('weekly')} class="row"><input type="hidden" name="roomId" value={room.id} />
              {#if room.weekly.state === 'live'}<button name="on" value="no" class="ghost">Close it in {room.name}</button>{:else}<button name="on" value="yes">I'm here. Open it in {room.name}</button>{/if}</form>
          {/if}
          <form method="POST" action={act('ritual')} class="decide">
            <input type="hidden" name="roomId" value={room.id} />
            <label>Day <select name="weekday">{#each ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as d, i (d)}<option value={i} selected={room.weekly?.day === d}>{d}</option>{/each}</select></label>
            <label>Time (South African time, HH:MM) <input name="time" pattern="[0-2][0-9]:[0-5][0-9]" defaultValue={room.weekly?.time ?? '19:00'} required /></label>
            <label>Opening question 1 <input name="q1" maxlength="160" defaultValue={room.weekly?.questions[0] ?? ''} required /></label>
            <label>Opening question 2 <input name="q2" maxlength="160" defaultValue={room.weekly?.questions[1] ?? ''} required /></label>
            <label>Opening question 3 <input name="q3" maxlength="160" defaultValue={room.weekly?.questions[2] ?? ''} required /></label>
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
        <p class="meta" data-said-yes={rq.saidYes}>{rq.saidYes ? 'He said yes.' : 'He was asked and has not answered. Words can open only after his yes.'}</p>
        <form method="POST" action={act('rally')} class="row">
          <input type="hidden" name="postId" value={rq.id} /><input type="hidden" name="edits" value={rq.edits} />
          <!-- L986 (operator, Q46): stickers are already picked, so words open only when he picks them -->
          <fieldset><legend>What men can send {rq.handle}</legend>
            <label class="pick"><input type="radio" name="decision" value="declined" checked /> Keep to stickers</label>
            <label class="pick"><input type="radio" name="decision" value="opened" disabled={!rq.saidYes} /> Open words too</label></fieldset>
          <button>Save for {rq.handle}</button>
        </form>
      </article>
    {/each}
    <h2 class="section">Rally words in review</h2>
    <p><a href="/moderate/unchecked?why={encodeURIComponent(data.why)}">Words nobody checked yet: what came in while no moderator was on</a></p>
    <p class="demo">A peer's word on an open rally shows as "In review" until you have seen it. You can only show it here; a report is how a word is removed.</p>
    {#if data.words.length === 0}<p class="empty">No words waiting.</p>{/if}
    {#each data.words as w (w.id)}
      <article class="item">
        <h3>{w.handle} on "{w.postExcerpt}"</h3>
        <p class="body">{w.body}</p>
        <form method="POST" action={act('word')} class="row">
          <input type="hidden" name="id" value={w.id} /><input type="hidden" name="edits" value={w.edits} />
          <button>Show {w.handle}'s word</button>
        </form>
      </article>
    {/each}
    <!-- F5 (N56): "Ask for a second look". Never your own decision. -->
    <h2 class="section">Second looks</h2>
    {#if data.looks.items.length === 0}<p class="empty">Nothing waiting for you.</p>{/if}
    {#if data.looks.waitingForAnother}<p class="demo" data-waiting-another>{data.looks.waitingForAnother} waiting for another moderator: you decided on {data.looks.waitingForAnother === 1 ? 'it, or it is' : 'them, or they are'} about you.</p>{/if}
    {#each data.looks.items as l (l.id)}
      <article class="item" data-look={l.id}>
        <h3>{l.handle}: {l.kind === 'timeout' ? `paused in ${l.room} until ${l.until ? whenSA(l.until) : ''}` : l.kind === 'warning' ? `warned about his ${l.what}${l.room ? ` in ${l.room}` : ''}` : `${l.what} removed${l.room ? ` in ${l.room}` : ''}`}</h3>
        <p class="body" class:muted={!l.words}>{l.words ?? '(his words are gone)'}</p>
        {#each l.before as old, i}<p class="meta">Before edit {i + 1}:</p><p class="body">{old}</p>{/each}
        <p class="meta">What he was told: {l.reason}{l.note ? ` ${l.note}` : ''}</p>
        {#each l.staffNotes.filter(Boolean) as sn}<p class="meta">Note from {l.staffNotes.length > 1 ? 'a moderator who removed it' : 'the first moderator'}: {sn}</p>{/each}
        <p class="reason">He says: {[...l.answers, ...(l.hisNote ? [l.hisNote] : [])].join('. ') || 'nothing more'}</p>
        <form method="POST" action={act('look')} class="decide">
          <input type="hidden" name="id" value={l.id} /><input type="hidden" name="rulings" value={l.staffNotes.length} />
          <label>Your reason (he reads this) <input name="reason" required maxlength="300" /></label>
          <div class="row">
            <button name="outcome" value="kept" class="ghost">Keep the decision about {l.handle}</button>
            <button name="outcome" value="changed">Change the decision about {l.handle}</button>
          </div>
        </form>
      </article>
    {/each}
    <h2 class="section">Reports</h2>
    {#if data.items.length === 0}<p class="empty">{data.taken.length ? 'Nothing else is waiting.' : 'Nothing waiting.'}</p>{/if}
    <!-- L839: that it is taken and until when. Never by whom, or why -->
    {#each data.taken as t (t.id)}<p class="meta" data-taken>Another moderator is reading a report about {what(t.kind)}. It comes back at the latest {FMT_DATE_TIME.format(new Date(t.until))}.</p>{/each}
    {#each data.items as item, i (item.id)}
      <article class="item">
        <h2 id="report-{item.id}">Report about {what(item.kind)}{item.isDemo ? ' (demo content)' : ''}</h2>
        <p class="meta">Filed {new Date(item.createdAt).toLocaleString()}{item.roomId ? ` · room ${item.roomId}` : ''}</p>
        {#if item.target}
          <p class="body">{item.target.body}</p>
          <p class="meta">Posted by {item.target.handle}</p>
          {#each item.target.before as old, i}<p class="meta">Before edit {i + 1}:</p><p class="body">{old}</p>{/each}
        {:else if item.kind === 'post'}
          <p class="body muted">(post no longer available)</p>
        {:else}
          <p class="body muted">Target: {item.ref}</p>
          {#if item.kind === 'dm'}<p class="meta">You can't see private messages. Decide on what the reporter wrote.</p>{/if}
        {/if}
        {#if item.grootman}<p class="meta" data-grootman><strong>He walks with men as their grootman. That role is paused until you decide, and opens again when you do.</strong> If it should not open again, an admin can end it on the Grootmen page. Speak to one before you decide.</p>{/if}
        {#if item.reason}<p class="reason">Reporter wrote: {item.reason}</p>{/if}
        <p><a href="/moderate/report/{item.id}?why={encodeURIComponent(data.why)}" aria-describedby="report-{item.id}">{item.kind === 'post' ? (data.withCare.includes(item.id) ? 'Read it in its thread' : 'Read it in its thread, or warn him and keep it up') : 'What was decided before'}</a></p>
        {#if item.until}<form method="POST" action={act('giveBack')} class="row" data-yours><input type="hidden" name="id" value={item.id} /><p class="meta">You have this one until {FMT_DATE_TIME.format(new Date(item.until))}. Nobody else can decide it.</p><button class="ghost" aria-describedby="report-{item.id}">Give it back</button></form>{/if}
        {#if item.mine}<p class="meta" data-mine><strong>This is about you, so a different moderator decides.</strong></p>{/if}
        {#if data.ai && item.kind === 'post' && !data.withCare.includes(item.id)}
          {@const s = data.suggestions[item.id]}
          <!-- L75: advice from an AI model, labelled as such; the decision below is the moderator's -->
          <section class="ai" aria-labelledby="ai-{item.id} report-{item.id}"><!-- J6/J7, L732: named by its place in the queue and the report's heading, so two reports about the same kind of thing are never alike -->
            <span id="ai-{item.id}" class="sr-only">AI suggestion for number {i + 1} of {data.items.length}:</span>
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
        {#if data.withCare.includes(item.id) && !item.mine}
          <!-- L977: with the review queue: no rule, no pause, no notice. Covering closes the report and the care goes on -->
          <p class="reason"><strong>This post is with the review queue.</strong> The man may not be okay, so it can't be removed with a rule. Cover it if it could hurt other men: only he sees it then, with the help numbers. Nothing is held against him.</p>
          <form method="POST" action={act('cover')}><input type="hidden" name="id" value={item.id} /><button aria-label="Cover it for now: report {i + 1} of {data.items.length}">Cover it for now</button></form>
        {/if}
        {#if !item.mine}<form method="POST" action={act('decide')} class="decide">
          <input type="hidden" name="id" value={item.id} />
          <label for="note-{item.id}">{item.times >= mod.noteWhenReported ? `Your note. This was reported ${item.times} times, so to keep it, write why` : 'Your note, if you want to add one (kept with your decision)'}</label>
          <input id="note-{item.id}" name="note" maxlength="300" />
          {#if data.withCare.includes(item.id)}<!-- L977: nothing here lands on him -->
          {:else if item.kind === 'post' || item.kind === 'shoutout'}
            <!-- F5: only used when it is removed: the rule's words go to him, then your line -->
            <label>If you remove it: the rule it broke (he reads this)
              <select name="rule"><option value="">Pick a rule</option>{#each mod.rules as r (r.id)}<option value={r.id}>{r.label}</option>{/each}</select></label>
            <label>A line to him (optional) <input name="toHim" maxlength="300" /></label>
            {#if item.kind === 'post'}<label>Also pause his posting in this one room
              <select name="timeout"><option value="0">No pause</option>{#each mod.timeoutHours as h (h)}<option value={h}>{span(h)}</option>{/each}</select></label>{/if}
            {#if item.target}<NoticePreview target={item.target}/>{/if}
          {:else}<input type="hidden" name="rule" value="other" /><input type="hidden" name="toHim" value="-" />{/if}
          <div class="row">
            {#if item.kind === 'post' || item.kind === 'shoutout'}
              <button name="decision" value="kept" class="ghost">Keep</button>
              {#if !data.withCare.includes(item.id)}<button name="decision" value="removed">Remove{item.kind === 'post' ? ' post' : ''}</button>{/if}
            {:else}<button name="decision" value="kept">Close this report</button>{/if}
          </div>
        </form>{/if}
      </article>
    {/each}
  {/if}
  <AppLink />
</main>
</LookPage>

<style>
  /* U2d: the look comes from the shared page shell (look.css .lk-page); here only this page's own parts */
  .demo a { text-decoration: underline; }
  .demo { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .why, .decide { display: grid; gap: 8px; min-width: 0; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: grid; gap: 4px; }
  .pick { display: flex; align-items: center; gap: 10px; min-height: 48px; }
  .pick input { width: 22px; height: 22px; min-height: 0; margin: 0; flex: none; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .empty, .muted, .ok { color: var(--t-muted); }
  .ok { margin: 0; }
  .item { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: grid; gap: 10px; min-width: 0; overflow-wrap: anywhere; } /* L988: break-word leaves a long word its full width in a grid */
  .meta, .reason { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  button { min-height: 48px; padding: 0 20px; border: 0; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(12px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
  button.ghost { background: var(--t-wash); color: var(--t-text); }
  input, textarea, select { width: 100%; box-sizing: border-box; min-width: 0; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  h2.section { margin: 10px 0 0; }
  .item h2 { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  h3 { margin: 0; font-size: calc(15px * var(--lk-a)); overflow-wrap: anywhere; }
  textarea { min-height: 140px; resize: vertical; padding: 12px 14px; }
  .ai { padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-page); box-shadow: inset 0 0 0 1px var(--lk-hair); display: grid; gap: 6px; }
  .ai p { margin: 0; font-size: calc(14px * var(--lk-a)); }
  .ai-label { color: var(--t-text); }
</style>
