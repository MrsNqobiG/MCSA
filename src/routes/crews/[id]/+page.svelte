<!-- N89 Crew page. F7 (22 Dec 2026): real, /api/crews/[id]. For the men in it. This week's goal shows only who is done; no
     winner, no counts, no streaks, no rallies. A message opens as a post, where he can edit, delete or report it.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed.
     L1504: the crew's fire heads its page, the week's goal is set large, and what is not the next step is a link, not a bar. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Flame from '$lib/look/Flame.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { refForContent } from '$lib/client-ref.js';
  import { ago } from '$lib/post-client';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, loadCrew, missedYou, say, setMine, whenSA, type CrewPage } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadCrew>> | null>(null);
  const crew = $derived(got?.state === 'ok' ? got.crew : null);
  let value = $state(''), error = $state(''), busy = $state('');
  const refFor = refForContent();
  async function load() { got = null; got = await loadCrew(fetch, id); }
  onMount(async () => {
    // F23: a milestone he chose to share; nothing goes until he sends it, and Back never fills it in again
    if (page.state.crewText) { value = page.state.crewText.slice(0, 1000); void goto('', { shallow: true, replace: true, state: {} }); }
    else if (page.url.searchParams.has('start')) { value = "I'd like to talk today, if someone has time."; history.replaceState(history.state, '', location.pathname); } // F40: never that he checked in; nothing goes until he sends it, and it is not there again on Back or a reload
    await load();
    if (crew?.me.suggest) void setMine(fetch, id, { suggestionDone: true }); // decisions, 24 Oct: a suggestion appears once
  });
  const put = (c: CrewPage) => { got = { state: 'ok', crew: c }; };

  async function send(e: SubmitEvent) {
    e.preventDefault();
    const body = value.trim();
    if (busy) return;
    if (!body) { error = 'Write a message first.'; return; }
    busy = 'send'; error = '';
    const r = await say(fetch, id, body, refFor(body));
    if (r.ok) {
      if (value.trim() === body) value = ''; // he may have started the next one while this was sending
      const again = await loadCrew(fetch, id);
      if (again.state === 'ok') put(again.crew); else toast('Sent. Open this page again to see it here.', { kind: 'done' });
    } else error = crewWhyNot('Your message was not sent. It is still here.', r.reason);
    busy = '';
  }
  async function older() {
    if (!crew?.older || busy) return;
    busy = 'older';
    const r = await loadCrew(fetch, id, crew.older);
    if (r.state === 'ok') put({ ...crew, messages: [...r.crew.messages, ...crew.messages], older: r.crew.older });
    else toast("Couldn't get older messages. Try again.", { kind: 'error' });
    busy = '';
  }
  async function mine(s: Parameters<typeof setMine>[2], done: Partial<CrewPage['me']>) {
    if (!crew) return;
    const before = crew;
    put({ ...crew, me: { ...crew.me, ...done } });
    const r = await setMine(fetch, id, s);
    if (!r.ok) { put(before); toast(crewWhyNot('That was not saved.', r.reason), { kind: 'error' }); }
  }
  async function nudge(handle: string) {
    if (busy) return;
    busy = handle;
    const r = await missedYou(fetch, id, handle);
    toast(r.ok ? `Sent. If ${handle} takes these, he'll see it.` : crewWhyNot('Not sent.', r.reason), { kind: r.ok ? 'done' : 'error' });
    busy = '';
  }
</script>

<svelte:head><title>Crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-page lk-open" data-screen-code="N89" data-state={got?.state ?? 'loading'}>
    {#if crew}
      <header class="head">
        <div class="hearth"><Flame level={crew.huddle?.state === 'live' ? 1 : 0.72}/></div>
        <h1>{crew.name}</h1>
        <p class="lede">{crew.theme} · {crew.language} · {crew.time}</p>
      </header>
      {#if crew.smallCrew}<aside class="panel" aria-label="An offer"><p>Your crew is small right now. There is another one like it.</p><a class="go" href="/crews/{id}/merge">See the other crew</a></aside>{/if}
      {#if crew.huddle}
        <section class="panel" aria-labelledby="n89-h">
          <h2 id="n89-h">Huddle</h2>
          <p>{crew.huddle.state === 'live' ? 'On right now.' : crew.huddle.state === 'ended' ? 'Done for this week.' : whenSA(crew.huddle.startsAt)}</p>
          {#if crew.huddle.state !== 'ended' && crew.huddle.opener}<p>{crew.huddle.opener.me ? 'You open this one.' : `${crew.huddle.opener.handle ?? 'One of your brothers'} opens.`}</p>{/if}
          <a class="lk-btn wide" class:ghost={crew.huddle.state !== 'live'} href="/crews/{id}/huddle">{crew.huddle.state === 'live' ? 'Go in' : 'Open the huddle'}</a>
          <a class="go" href="/crews/{id}/awards">Monthly awards</a>
        </section>
      {/if}
      <section class="panel" aria-labelledby="n89-g">
        <h2 id="n89-g">This week's goal</h2>
        {#if crew.goal}
          <p class="goal"><strong>{crew.goal.text}</strong></p>
          {#if crew.goal.mine || crew.goal.done.length}<p data-done>Done: {[...(crew.goal.mine ? ['you'] : []), ...crew.goal.done].join(', ')}</p>{/if}
        {:else}<p>Your crew has not picked a goal for this week yet.</p>{/if}
        <a class="go" href="/crews/{id}/goal">{crew.goal ? 'Open the goal' : 'Pick a goal'}</a>
      </section>
      {#if crew.me.suggest}
        <aside class="panel" aria-label="A suggestion">
          <p>A Fireside is a good place to meet more men who care about the same things.</p>
          <a class="go" href="/?screen=rooms">See the Firesides</a>
          <button type="button" class="lk-btn ghost wide" onclick={() => mine({ suggestionDone: true }, { suggest: false })}>Hide this</button>
        </aside>
      {/if}
      <section class="panel" aria-labelledby="n89-c">
        <h2 id="n89-c">Crew chat</h2>
        {#if crew.older}<button type="button" class="lk-btn ghost wide" disabled={busy === 'older'} onclick={older}>{busy === 'older' ? 'Getting them…' : 'Show older messages'}</button>{/if}
        <ol class="chat">
          {#each crew.messages as m (m.id)}
            <li class:me={m.mine}><p class="by">{m.mine ? 'You' : m.handle} · {ago(m.at)}{m.reply ? ' · a reply' : ''}</p><p class="words">{m.body}</p><a href="/posts/{m.id}" aria-label="{m.mine ? 'Change or delete your message' : `Open or report the message from ${m.handle}`}: {m.body.slice(0, 40)}">{m.mine ? 'Change or delete' : 'Open or report'}</a></li>
          {:else}<li class="none">No messages yet. Say hello.</li>{/each}
        </ol>
        <form class="lk-form" onsubmit={send} novalidate>
          <Field name="crewMessage" label="Message your crew" hint={crew.heavyRead ? 'The men in this crew see it. Our team reads it only if a man reports it, or if its words sound heavy.' : 'The men in this crew see it. Our team reads it only if a man reports it. Nobody at MCSA is alerted by what you write here: if you need a person now, open Help.'} multiline maxlength={1000} error={error || undefined} bind:value/>
          <HeavyOffer text={value}/>
          <button type="submit" class="lk-btn wide" disabled={busy === 'send'}>{busy === 'send' ? 'Sending…' : 'Send to crew'}</button>
        </form>
      </section>
      <section class="panel" aria-labelledby="n89-m">
        <h2 id="n89-m">Brothers</h2>
        <ul class="men">
          {#each crew.members as m (m.handle)}
            <li><span class="who">{m.me ? 'You' : m.handle}</span>
              {#if !m.me}<button type="button" class="lk-btn sm ghost" disabled={busy === m.handle} aria-label="Missed you: tell {m.handle}" onclick={() => nudge(m.handle)}>Missed you</button><a class="thank" href="/shoutouts/new?to={encodeURIComponent(m.handle)}" aria-label="Send {m.handle} a shoutout">Shoutout</a>{/if}</li>
          {/each}
        </ul>
        <p>{crew.guide}</p>
        <Toggle label="Hide my row" detail="The others won't see you in this list or in Done. They still see your messages." bind:checked={() => crew.me.hideRow, (v) => void mine({ hideRow: v }, { hideRow: v })}/>
        <Toggle label="Mute “Missed you”" detail="Nobody is told that you muted these." bind:checked={() => crew.me.muteNudges, (v) => void mine({ muteNudges: v }, { muteNudges: v })}/>
      </section>
      <section class="panel" aria-labelledby="n89-r">
        <h2 id="n89-r">Our charter</h2>
        <ul class="rules">{#each CREWS_COMMUNITY.crews.charterRules as r (r)}<li>{r}</li>{/each}{#if crew.extraLine}<li>{crew.extraLine}</li>{/if}</ul>
      </section>
      <section class="panel" aria-labelledby="n89-i">
        <h2 id="n89-i">Bring a brother</h2>
        <p>Give him this code. It works while the crew has a place open.</p>
        <p class="code" data-code>{crew.code}</p>
      </section>
      <a class="go" href="/crews/{id}/leave">Leave or move</a>
    {:else}<h1>Crew</h1><PageState state={got?.state ?? 'loading'} what="this crew" retry={load} gone="You are not in this crew."/>{/if}
    <p class="small"><a href="/crews">Back to My crew</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .crew-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  /* the crew's own fire, dark in both themes; the name and the words under it sit on the plain dark, clear of the glow */
  .head { margin: 14px -22px 0; padding: 18px 22px 24px; display: flex; flex-direction: column; gap: 8px; background: radial-gradient(75% 130px at 50% 104px, color-mix(in srgb, var(--z-glow) 46%, var(--z-ink)), var(--z-ink)); }
  :global([data-theme="dark"]) .head { background: radial-gradient(75% 130px at 50% 104px, color-mix(in srgb, var(--z-glow) 46%, var(--z-ink)), transparent); }
  .hearth { --h: 128px; --fire-h: 112px; --fire-y: 14%; position: relative; height: var(--h); }
  .head h1 { margin: 0; color: var(--z-paper); overflow-wrap: anywhere; }
  .head .lede { color: color-mix(in srgb, var(--z-paper) 82%, var(--z-ink)); }
  .head + .panel { border-top: 0; padding-top: 6px; }
  .panel .goal { font: 500 min(calc(34px * var(--lk-a)), 12vw) / 1.1 var(--lk-display); font-synthesis: none; text-wrap: balance; }
  .goal strong { font-weight: inherit; }
  .go { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; font-weight: 700; text-decoration: underline; }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .chat, .men { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .chat li { padding: 10px 0 2px; border-top: 1px solid var(--lk-hair); }
  .chat .by { font-size: calc(13px * var(--lk-a)); font-weight: 700; }
  .chat li.me .by { color: var(--t-accent); }
  .thank { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .panel .chat .words { white-space: pre-wrap; font-size: calc(17px * var(--lk-a)); }
  .chat a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-size: calc(13.5px * var(--lk-a)); }
  .men { gap: 0; }
  .men li { padding: 12px 0 6px; border-top: 1px solid var(--lk-hair); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; }
  .men .lk-btn { width: auto; }
  .who { flex: 1 0 100%; /* his name on its own line, whole; what he can do for him together under it */ font: 500 min(calc(21px * var(--lk-a)), 9vw) / 1.15 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  /* the code is what he hands over: the one framed thing here */
  .panel .code { align-self: flex-start; max-width: 100%; padding: 14px 20px; border: 1px solid var(--lk-hair); border-radius: var(--lk-radius-card); font-weight: 700; font-size: min(calc(26px * var(--lk-a)), 10vw); letter-spacing: 0.1em; }
  .rules { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
