<!-- Batch 07 · N89 Crew page [D].
     Built with LookPage and the kit (Field, Toggle, SubmitButton, Toaster, toast, Icon).
     Board: shared weekly crew goal ("done" ticks only, zero winner/Man Power Δ131), wins, upcoming link-up;
     zero crew streaks (Δ130), gentle stickers only in sensitive crews, no rallies inside a crew,
     mutable warm "Missed you" nudge (Δ048), "Hide my row" [P], one-time C35 Fireside suggestion (Δ136).
     Reviewed 19 Dec: demo only — no crew store exists. Ticks, nudges and chat stay on this page and every message says
     so; nothing claims to be sent. Crew chat has no per-message report control yet (listed for the operator). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import {
    FULL_CREW_STICKERS,
    GENTLE_CREW_STICKERS,
    filterCrewGoalDoneTicks,
    validateCrewChatMessage
  } from '$lib/crews-live.js';

  type ChatMsg = { id: string; handle: string; at: string; body: string; sticker?: string };

  let { data } = $props();
  const crew = $derived(data.crew);
  const icon16 = { size: 16 };
  const stickers = $derived(crew.sensitive ? GENTLE_CREW_STICKERS : FULL_CREW_STICKERS);

  const members = [
    { handle: 'You', isMe: true },
    { handle: 'Member003_demo', isMe: false },
    { handle: 'Member005_demo', isMe: false },
    { handle: 'GrootmanSipho_demo', isMe: false }
  ];

  let myGoalDone = $state(false);
  let checked = $state(false);
  let missedNudgesMuted = $state(false);
  let showSuggestion = $state(true);
  let value = $state('');
  let chatError = $state('');
  let selectedSticker = $state('');
  let messages: ChatMsg[] = $state([
    { id: 'cm-1', handle: 'Member003_demo', at: 'Today 18:10', body: 'Checking in early before Thursday huddle — keeping it steady.' },
    { id: 'cm-2', handle: 'GrootmanSipho_demo', at: 'Today 18:22', body: 'Sharp mfethu, see you on the board tonight.' }
  ]);

  const goalTicks = $derived(
    filterCrewGoalDoneTicks([
      { handle: 'Member003_demo', done: true, doneAt: 'Tue' },
      { handle: 'Member005_demo', done: false },
      { handle: 'You', done: myGoalDone, doneAt: 'Today' }
    ])
  );

  // his words leave the box when he sends, but the way to help stays on the page
  let heavySent = $state(false);
  const heavyChat = $derived(heavySent || hasHeavyWordsInText(value));
  const hideRowToggleProps = {
    label: 'Hide my row on the crew board',
    detail: 'Optional privacy switch — your own "days showed up" stays private to you anyway.'
  };
  const chatFieldProps = $derived({
    name: 'crewMessage',
    label: 'Message your crew',
    hint: crew.sensitive
      ? 'Nobody gets messages here yet: this crew is only an example. Gentle stickers only.'
      : 'Nobody gets messages here yet: this crew is only an example.',
    multiline: true,
    maxlength: 1000,
    error: chatError || undefined
  });

  function tickGoal() {
    myGoalDone = !myGoalDone;
    toast(myGoalDone ? 'Demo only: ticked on this page, not saved.' : 'Tick removed.', { kind: 'info' });
  }

  function sendMissedYou(handle: string) {
    if (missedNudgesMuted) {
      toast('Missed-you nudges are muted.', { kind: 'info' });
      return;
    }
    toast(`Demo only: nothing was sent to @${handle}.`, { kind: 'info' });
  }

  function sendChat(event: SubmitEvent) {
    event.preventDefault();
    chatError = '';
    const check = validateCrewChatMessage({ body: value, sensitive: crew.sensitive });
    if (!check.ok) {
      chatError = check.reason === 'too_long' ? 'Keep your message under 1000 characters.' : 'Write a message before sending.';
      return;
    }
    messages = [
      ...messages,
      {
        id: `cm-local-${messages.length + 1}`,
        handle: 'You',
        at: 'Demo, not sent',
        body: check.body,
        sticker: selectedSticker || undefined
      }
    ];
    heavySent ||= hasHeavyWordsInText(check.body);
    value = '';
    selectedSticker = '';
    toast('Demo only: shown on this page, not sent to your crew.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{crew.name} · Crew</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-page" data-screen-code="N89" data-sensitive-crew={crew.sensitive ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA{#if crew.sensitive} · SENSITIVE CREW{/if}</p>
    <h1>{crew.name}</h1>
    <p class="lede">{crew.themeLabel} · {crew.language} · Weekly huddle: {crew.time}</p>
    <p class="meta">Guide: {crew.guideHandle} · Your own days showed up stay private to you (zero crew streaks, Δ130).</p>

    <section class="panel" aria-labelledby="n89-goal-h">
      <p class="lk-label">This week's shared crew goal (no winner, no Man Power · Δ131)</p>
      <h2 id="n89-goal-h">15 phone-free minutes with family or a brother</h2>
      <p class="meta">
        Done ticks:
        {#each goalTicks.doneMembers as dm, idx (dm.handle)}
          {idx > 0 ? ', ' : ''}@{dm.handle}
        {/each}
      </p>
      <div class="row-acts">
        <button type="button" class="lk-btn sm" data-action="n89.tickDone" aria-pressed={myGoalDone} onclick={tickGoal}>
          <Icon name="circle-check" {...icon16}/> <span>{myGoalDone ? 'Done ticked' : 'Tick done'}</span>
        </button>
        <a class="lk-btn sm ghost" href="/crews/{crew.id}/goal">Open crew goal</a>
        <a class="lk-btn sm ghost" href="/crews/{crew.id}/huddle">Open weekly huddle</a>
      </div>
    </section>

    {#if showSuggestion}
      <aside class="panel" aria-label="One-time Fireside suggestion (C35, Δ136)">
        <p class="meta"><strong>Suggested once after joining:</strong> pull up a chair in the Fatherhood Fireside or join a monthly crew link-up.</p>
        <div class="row-acts">
          <a class="lk-btn sm ghost" href="/?screen=rooms">Open Firesides</a>
          <button type="button" class="lk-btn sm ghost" onclick={() => (showSuggestion = false)}>Dismiss</button>
        </div>
      </aside>
    {/if}

    <section class="panel" aria-labelledby="n89-members-h">
      <h2 id="n89-members-h">Crew brothers</h2>
      <ul class="members">
        {#each members as m (m.handle)}
          {#if !(m.isMe && checked)}
            <li class="mrow">
              <span class="who">{m.isMe ? 'You' : `@${m.handle}`}</span>
              {#if !m.isMe}
                <div class="m-acts">
                  <button
                    type="button"
                    class="lk-btn sm ghost"
                    data-action="n89.missedYou"
                    onclick={() => sendMissedYou(m.handle)}
                  >
                    Warm check-in
                  </button>
                  <a class="lk-btn sm ghost" href="/shoutouts/new?to={encodeURIComponent(m.handle)}">Shoutout</a>
                </div>
              {/if}
            </li>
          {/if}
        {/each}
      </ul>
      <Toggle bind:checked {...hideRowToggleProps}/>
      <label class="mute-row">
        <input type="checkbox" bind:checked={missedNudgesMuted}/>
        <span>Mute warm "missed you" check-ins (Δ048)</span>
      </label>
    </section>

    <section class="panel" aria-labelledby="n89-chat-h">
      <h2 id="n89-chat-h">Crew chat</h2>
      <ol class="chat">
        {#each messages as m (m.id)}
          <li class="msg">
            <p class="mwho">@{m.handle} · {m.at}{#if m.sticker} · [{m.sticker}]{/if}</p>
            <p class="mbody">{m.body}</p>
          </li>
        {/each}
      </ol>

      <div class="stickers" role="group" aria-label="Optional crew sticker">
        {#each stickers as st (st)}
          <button
            type="button"
            class="stk"
            aria-pressed={selectedSticker === st}
            onclick={() => (selectedSticker = selectedSticker === st ? '' : st)}
          >
            {st}
          </button>
        {/each}
      </div>

      <form class="lk-form" onsubmit={sendChat} novalidate>
        <Field bind:value {...chatFieldProps}/>
        {#if heavyChat}
          <aside class="heavy-offer" data-plain="" aria-label="Help is available">
            <p>Those words sound heavy. Nobody gets messages here, but real help is one tap away.</p>
            <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
          </aside>
        {/if}
        <button type="submit" class="lk-btn wide" disabled={!mounted}>Send to crew (demo)</button>
      </form>
    </section>

    <nav class="foot-acts" aria-label="Crew tools and settings">
      <a class="lk-btn ghost wide" href="/wins/new">Post a win to this crew (MJ-17)</a>
      <a class="lk-btn ghost wide" href="/crews/{crew.id}/awards">Monthly huddle awards (MJ-34)</a>
      <a class="lk-btn ghost wide" href="/crews/charter?crew={encodeURIComponent(crew.id)}">Read crew charter</a>
      <a class="lk-btn ghost wide" href="/crews/{crew.id}/merge">Crew merge offer (MJ-20)</a>
      <a class="lk-btn ghost wide" href="/crews/{crew.id}/leave">Leave or move crew (MJ-21)</a>
    </nav>
  </main>
</LookPage>
<Toaster/>

<style>
  .crew-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .row-acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .row-acts button { display: inline-flex; align-items: center; gap: 6px; }
  .members { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .mrow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .who { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .m-acts { display: flex; flex-wrap: wrap; gap: 6px; }
  .mute-row { display: flex; gap: 10px; align-items: center; min-height: 48px; font-size: calc(14px * var(--lk-a)); cursor: pointer; }
  .mute-row input { width: 20px; height: 20px; accent-color: var(--t-text); }
  .chat { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .msg { padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; gap: 4px; }
  .mwho { margin: 0; font-size: calc(12.5px * var(--lk-a)); font-weight: 700; color: var(--t-muted); }
  .mbody { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .stickers { display: flex; flex-wrap: wrap; gap: 6px; }
  .stk { min-height: 48px; padding: 0 10px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .stk[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .foot-acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
