<!-- N52 Grootman home, GM-11 My men (L433; rebuilt F148). Help first. Where he stands (walking, or on a break), his men by
     handle only, and what waits. The "not safe" card opens the help options: it never alerts a team about another man (new
     crisis behaviour with no consent basis; config.notBuilt lists it). Men are in name order, never by activity. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { keepList } from '$lib/kept-lists';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY, WHEN, dayOf } from '$lib/sa-time';
  let { data } = $props();
  // F502: his list for when there is no signal: a handle, and a time to talk
  onMount(() => { void keepList('men', data.men.map((m) => ({ t: m.handle, d: [`Together since ${FMT_DAY.format(new Date(m.since))}`, ...(m.plan ? [`${m.plan.accepted ? 'You talk' : m.plan.mine ? 'You suggested' : 'He suggested'} ${WHEN.format(new Date(m.plan.at))}`] : [])] }))); });
  const waiting = $derived(data.men.reduce((n, m) => n + m.toCosign, 0));
</script>

<svelte:head><title>Your men · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="home" data-screen-code="N52" data-break={data.away ? 'on' : 'off'}>
  <h1>Your men</h1>
  {#if data.warned}<p><a class="back" href="/grootman/warning">Read what was written to you about your work as a grootman</a></p>{/if}
  {#if data.paused}
    <section class="lk-card lk-pad" aria-labelledby="gm-p" data-screen-part="GM-33">
      <h2 id="gm-p">Your grootman role is paused</h2>
      <p>A person is looking at something that was reported. Nothing is decided.</p>
      <ul class="plain">
        <li>For now you can't see your men's goals here, plan a time, set a task or be asked to walk with a man.</li>
        <li>Your men are told only that you can't walk with them right now.</li>
        <li>The rest of the app is yours as always.</li>
        <li>When it is done, you are told here, with the reason if you are warned or your role ends. Then you can ask for a second look by somebody else. We can't say how long it takes.</li>
      </ul>
      <p>Please don't ask your men about it.</p>
      <a class="lk-btn wide" href="/settings/contact?about=grootman">Write to the team</a>
      <p>This can sit heavy. You don't have to carry it alone.</p>
    </section>
  {/if}
  {#if data.back && !data.back.ended}
    <section class="lk-card lk-pad" aria-labelledby="gm-s">
      <h2 id="gm-s">{data.back.done ? 'You stepped back' : 'You are stepping back'}</h2>
      <p>{data.back.done ? 'Thank you for every man you walked with.' : `On ${WHEN.format(new Date(data.back.on))}. Until then nothing changes for your men.`}</p>
      <a class="lk-btn wide" href="/grootman/step-back">{data.back.done ? 'Walk with men again' : 'Undo it'}</a>
    </section>
  {/if}
  {#if data.offers}
    <section class="lk-card lk-pad" aria-labelledby="gm-m">
      <h2 id="gm-m">Could you walk with {data.offers === 1 ? 'a man' : 'these men'}?</h2>
      <p>{data.unanswered ? `${data.offers === 1 ? 'A man' : `${data.offers} men`} asked for a grootman. Nothing starts unless you both say yes.` : 'You said yes. Now it is up to him.'}</p>
      <a class="lk-btn wide" href="/grootman/match">{data.unanswered ? 'See who asked' : 'See where it stands'}</a>
    </section>
  {/if}
  {#if data.back?.ended}
    <section class="lk-card lk-pad" aria-labelledby="gm-e" data-screen-part="GM-44">
      <h2 id="gm-e">Your grootman role has ended</h2>
      <p>A person at MCSA looked at something that was reported and decided this. No computer did.</p>
      <ul class="plain">
        <li>You no longer walk with men as their grootman. They are told only that it ended.</li>
        <li>The rest of the app is yours as always.</li>
        <li>You can read what was written about it. If you think it is wrong, you can ask once for a second look by somebody else.</li>
      </ul>
      <a class="lk-btn wide" href="/grootman/second-look">Read why, or ask for a second look</a>
      <p>This can sit heavy. You don't have to carry it alone.</p>
    </section>
  {:else if data.paused}<!-- said above -->
  {:else if !data.men.length && data.walked}
    <p role="status">You walk with nobody right now.</p>
    {#if !data.back}<p>When the team thinks of a man for you, he shows here. If you would rather not be asked, you can <a class="back" href="/grootman/step-back">step back</a>.</p>{/if}
  {:else if !data.men.length}
    <p role="status">You're not set up as a grootman yet. A grootman mentors a small circle of men; the team sets that up. When you are, your men show here.</p>
  {:else}
    {#if data.away}
      <section class="lk-card lk-pad" aria-labelledby="gm-b">
        <h2 id="gm-b">You're on a break</h2>
        <p>{data.away.backOn ? `Until ${dayOf(data.away.backOn)}.` : 'Until you come back.'} Your men know, and nothing here needs you now.</p>
        <a class="lk-btn wide" href="/grootman/break">I'm back, or change the day</a>
      </section>
    {/if}
    <p class="lede">Walk beside them. You check in and co-sign goals. You never carry a crisis alone, and you never see a man's journal or his check-ins.</p>
    <p class="small">You walk with {data.men.length === 1 ? 'one man' : `${data.men.length} men`}. {!data.paused && data.most < data.start ? `The team set ${data.most} as the most for you.` : `A grootman starts with at most ${data.most}.`}</p>
    <ul>
      {#each data.men as m (m.mentorshipId)}
        <li><a class="lk-card lk-pad" href="/grootman/{m.mentorshipId}" data-sveltekit-preload-data="off">
          <b>{m.handle}</b>
          <span>Together since {FMT_DAY.format(new Date(m.since))}</span>
          <span>{m.sharedGoals === 0 ? 'No goals shared yet' : `${m.sharedGoals} goal${m.sharedGoals === 1 ? '' : 's'} shared`}{m.toCosign ? ` · ${m.toCosign} to co-sign` : ''}</span>
          {#if m.wroteAt}<span>You last wrote to each other {FMT_DAY.format(new Date(m.wroteAt))}</span>{/if}
          {#if m.weekly}<span>Asked for a weekly check-in</span>{/if}
          {#if m.tasks}<span>{m.tasks === 1 ? '1 task he is busy with' : `${m.tasks} tasks he is busy with`}</span>{/if}
          {#if m.plan}<span>{m.plan.accepted ? `You talk ${WHEN.format(new Date(m.plan.at))}` : m.plan.mine ? `You suggested ${WHEN.format(new Date(m.plan.at))}` : `He suggested ${WHEN.format(new Date(m.plan.at))}. Say yes, or pick another.`}</span>{/if}
        </a></li>
      {/each}
    </ul>
    <a class="lk-btn wide ghost" href="/grootman/requests">Co-sign requests{waiting ? ` (${waiting} waiting)` : ''}</a>
    {#if data.finished}<a class="lk-btn wide ghost" href="/better-man/tasks/confirm">Finished tasks ({data.finished} to confirm)</a>{/if}
    {#if !data.away && !data.back}<a class="lk-btn wide ghost" href="/grootman/break">Take a break</a>{/if}
    {#if !data.back}<p><a class="back" href="/grootman/step-back">Step back for good</a></p>{/if}
  {/if}
  {#if data.his}<p><a class="back" href="/grootman/rules">{data.rules === 'read' ? 'Grootman rules' : data.rules === 'changed' ? 'The grootman rules changed: please read them' : 'Please read the grootman rules'}</a></p>
  {#if data.huddle}<a class="lk-btn wide ghost" href="/crews/{data.huddle.crew}/huddle">{data.huddle.live ? `The huddle of ${data.huddle.name} is on now` : `Next huddle: ${data.huddle.name}, ${WHEN.format(new Date(data.huddle.at))}`}</a>{/if}
  <p><a class="back" href="/grootman/crews">Crews I guide</a></p>
  <p><a class="back" href="/shoutouts">Shoutouts: yours, and give one</a></p>
  <p><a class="back" href="/grootman/awards">Your grootman award</a></p>
  <p><a class="back" href="/grootman/pay">Your pay</a></p>
  <p><a class="back" href="/grootman/support">Support for you</a></p>
  <p><a class="back" href="/grootman/choices">Your choices</a></p>
  <p><a class="back" href="/grootman/record">What's recorded about you</a></p>{/if}

  <section class="lk-card lk-pad" aria-labelledby="gm-o">
    <h2 id="gm-o">{data.onCall.title}</h2>
    <p>{data.onCall.note}</p>
    <a class="lk-btn wide" href="/help" data-sveltekit-reload>{data.onCall.label}</a>
  </section>
  <p><a class="back" href="/">Back to the app</a></p>
  <p><a class="back" href="/grootman/demo" data-sveltekit-reload>More pages to try (demos)</a></p>
</main>
</LookPage>

<style>
  .home { display: flex; flex-direction: column; gap: 14px; }
  .plain { list-style: disc; margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; font-size: calc(16px * var(--lk-a)); }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  section { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li a { margin: 0; display: flex; flex-direction: column; gap: 4px; min-height: 48px; color: inherit; text-decoration: none; overflow-wrap: anywhere; font-size: calc(17px * var(--lk-a)); }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
