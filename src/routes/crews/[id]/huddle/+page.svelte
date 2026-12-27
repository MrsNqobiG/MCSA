<!-- N90 Crew huddle. F8 (22 Dec 2026): real, /api/crews/[id]/huddle. The men take turns to open; what is said is a crew message.
     No polling (his data): he taps to see new messages. A grootman backup waits for the grootman approval (section 12.6).
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import Hearth from '$lib/look/Hearth.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { goto } from '$app/navigation';
  import { earnedLine } from '$lib/challenges-client';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { buildCalendarIcs } from '$lib/bookings-flow.js';
  import { refForContent } from '$lib/client-ref.js';
  import { ago } from '$lib/post-client';
  import { crewWhyNot, huddleAct, loadHuddle, say, whenSA } from '$lib/crews-client';

  const H = CREWS_COMMUNITY.crews.huddle;
  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadHuddle>> | null>(null);
  const h = $derived(got?.state === 'ok' ? got.huddle : null);
  let value = $state(''), error = $state(''), busy = $state(''), counted = $state(false), helped = $state('');
  const refFor = refForContent();
  let timer: ReturnType<typeof setTimeout> | undefined, gone = false;
  const left = () => (h ? Date.parse(h.endsAt) - Date.now() : 0);
  const wait = (ms: number, then: () => void) => { clearTimeout(timer); if (!gone) timer = setTimeout(then, ms); };
  async function arrive() {
    const r = await huddleAct(fetch, id, 'here');
    if (r.ok) { counted = r.body.counted === true; const line = earnedLine(r.body.manPower); if (line && !gone) toast(line, { kind: 'done', action: { label: 'See it', run: () => void goto('/profile/man-power') } }); }
    if (gone || counted) return;
    if (r.ok) wait(H.presentMinutes * 60_000 + 5_000, arrive);
    else if (r.reason === 'not_live') await refresh();
    else if (left() > 60_000) wait(60_000, arrive); // no signal: try again in a minute
  }
  /** on: say he is here. Not yet: open it by itself when it starts. */
  function watch() {
    if (h?.state === 'live') void arrive();
    else if (h?.state === 'upcoming') wait(Math.min(Math.max(Date.parse(h.startsAt) - Date.now(), 0) + 1_000, 86_400_000), async () => { await refresh(); watch(); });
  }
  async function load() { got = null; got = await loadHuddle(fetch, id); watch(); }
  onMount(() => { void load(); return () => { gone = true; clearTimeout(timer); }; });
  async function refresh() {
    busy = 'new';
    const r = await loadHuddle(fetch, id);
    if (r.state === 'ok') got = r; else toast("Couldn't get new messages. Try again.", { kind: 'error' });
    busy = '';
  }
  async function send(e: SubmitEvent) {
    e.preventDefault();
    const body = value.trim();
    if (busy) return;
    if (!body) { error = 'Write something first.'; return; }
    busy = 'send'; error = '';
    const r = await say(fetch, id, body, refFor(body));
    if (r.ok) { if (value.trim() === body) value = ''; await refresh(); if (h?.state === 'ended') toast('The huddle had ended. Your message is in the crew chat.', { kind: 'info' }); } else error = crewWhyNot('Your message was not sent. It is still here.', r.reason);
    busy = '';
  }
  async function act(what: 'cant_open' | 'close') {
    if (busy) return;
    busy = what;
    const r = await huddleAct(fetch, id, what);
    if (r.ok) await refresh(); else toast(crewWhyNot('Not saved.', r.reason), { kind: 'error' });
    busy = '';
  }
  function calendar() {
    const ics = h && buildCalendarIcs({ uid: `${id}-${h.day}`, start: h.startsAt });
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'mcsa.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
</script>

<svelte:head><title>Crew huddle · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="huddle lk-open" data-screen-code="N90" data-state={got?.state ?? 'loading'} data-huddle={h?.state}>
    {#if h}<Hearth level={h.state === 'live' ? 1 : 0.72}/>{/if}
    <h1>Crew huddle</h1>
    {#if h}
      <p class="lede">{h.crew.name} · {whenSA(h.startsAt)}</p>
      <section class="panel" aria-labelledby="n90-o">
        <h2 id="n90-o">{h.state === 'ended' ? 'Whose turn it was' : 'Who opens'}</h2>
        <p data-opener>{!h.opener ? 'Nobody yet. Whoever is there first can start.' : h.opener.me ? (h.state === 'ended' ? 'Yours.' : 'You open this one. Start with one of the questions below.') : h.opener.handle ?? 'One of the men in your crew. A man can choose not to be named.'}</p>
        {#if h.opener?.me && h.state !== 'ended'}<button type="button" class="go" data-action="n90.pass" disabled={busy === 'cant_open'} onclick={() => act('cant_open')}>I can't open this one</button>{/if}
        {#if h.state === 'upcoming'}
          <button type="button" class="go" data-action="n90.calendar" onclick={calendar}>Add to my calendar</button>
          <p class="small">The calendar entry says only "MCSA appointment".</p>
        {/if}
      </section>
      {#if h.state !== 'ended'}
        <section class="panel" aria-labelledby="n90-q">
          <h2 id="n90-q">Three opening questions</h2>
          <ol class="asks">{#each H.questions as q (q)}<li>{q}</li>{/each}</ol>
          <a class="go" href="/crews/{id}/goal">This week's goal</a>
        </section>
      {/if}
      {#if h.state !== 'upcoming'}
        <section class="panel" aria-labelledby="n90-t">
          <h2 id="n90-t">{h.state === 'live' ? 'The huddle is on' : 'What was said'}</h2>
          <ol class="chat">
            {#each h.messages as m (m.id)}<li class:me={m.mine}><p class="by">{m.mine ? 'You' : m.handle} · {ago(m.at)}</p><p class="words">{m.body}</p><a href="/posts/{m.id}" aria-label="{m.mine ? 'Change or delete your message' : `Open or report the message from ${m.handle}`}: {m.body.slice(0, 40)}">{m.mine ? 'Change or delete' : 'Open or report'}</a></li>
            {:else}<li>{h.state === 'live' ? 'Nobody has said anything yet.' : 'Nobody wrote anything this time.'}</li>{/each}
          </ol>
          {#if h.state === 'live'}
            <button type="button" class="go" disabled={busy === 'new'} onclick={refresh}>{busy === 'new' ? 'Getting them…' : 'See new messages'}</button>
            <form class="lk-form" onsubmit={send} novalidate>
              <Field name="huddleMessage" label="Say something" hint="It also shows in your crew chat." multiline maxlength={1000} error={error || undefined} bind:value/>
              <button type="submit" class="lk-btn wide" disabled={busy === 'send'}>{busy === 'send' ? 'Sending…' : 'Send to the huddle'}</button>
            </form>
            <p class="small" role="status">{counted ? 'You showed up today. It counts.' : left() > H.presentMinutes * 60_000 ? `Being here for ${H.presentMinutes} minutes counts as a day you showed up.` : ''}</p>
            {#if h.mayClose}<button type="button" class="lk-btn ghost wide" data-action="n90.close" disabled={busy === 'close'} onclick={() => act('close')}>Close the huddle</button>{/if}
          {/if}
          <!-- F131: outside the "live" block, so the offer does not vanish if the huddle ends as he sends -->
          <HeavyOffer text={value}/>
        </section>
      {/if}
      {#if h.state === 'ended'}
        <section class="panel" aria-labelledby="n90-h">
          <h2 id="n90-h">Did that help?</h2>
          <div role="status">{#if helped}<p>{helped === 'Not really' ? 'Thanks for saying so. If something is still on your mind, a person can listen.' : 'Good. See you next week.'}</p>{/if}</div>
          {#if !helped}<div class="row">{#each ['Yes', 'A bit', 'Not really'] as o (o)}<button type="button" class="lk-btn sm ghost" onclick={() => (helped = o)}>{o}</button>{/each}</div><p class="small">Only you see this. We don't keep it.</p>
          {:else if helped === 'Not really'}<a class="lk-btn wide" href="/help" data-sveltekit-reload>Help</a>{/if}
        </section>
      {/if}
      <a class="go" href="/crews/{id}/awards">Monthly awards</a>
    {:else}<PageState state={got?.state ?? 'loading'} what="the huddle" retry={load} gone="You are not in this crew."/>{/if}
    <p class="small"><a href="/crews/{id}">Back to the crew</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .huddle { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  /* L1505: the questions are what the men sit down with, so they are the large words here */
  .asks { margin: 0; padding: 0; list-style: none; counter-reset: q; }
  .asks li { counter-increment: q; display: grid; grid-template-columns: calc(1.3em) minmax(0, 1fr); padding: 14px 0; font: 500 min(calc(27px * var(--lk-a)), 11vw) / 1.16 var(--lk-display); font-synthesis: none; }
  .asks li + li { border-top: 1px solid var(--lk-hair); }
  .asks li::before { content: counter(q); color: var(--w-ember-text); }
  .huddle h1:not(:first-child) { margin-top: 0; }
  .row .lk-btn { width: auto; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .chat { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .chat li { padding: 10px 0 2px; border-top: 1px solid var(--lk-hair); }
  .chat .by { font-size: calc(13px * var(--lk-a)); font-weight: 700; }
  .chat li.me .by { color: var(--t-accent); }
  .chat .words { white-space: pre-wrap; font-size: calc(17px * var(--lk-a)); }
  .chat a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-size: calc(13.5px * var(--lk-a)); }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
