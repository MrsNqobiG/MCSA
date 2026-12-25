<!-- N52 Grootman home, GM-11 My men (L433; rebuilt F148). Help first. Where he stands (walking, or on a break), his men by
     handle only, and what waits. The "not safe" card opens the help options: it never alerts a team about another man (new
     crisis behaviour with no consent basis; config.notBuilt lists it). Men are in name order, never by activity. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY, WHEN, dayOf } from '$lib/sa-time';
  let { data } = $props();
  const waiting = $derived(data.men.reduce((n, m) => n + m.toCosign, 0));
</script>

<svelte:head><title>Your men · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="home" data-screen-code="N52" data-break={data.away ? 'on' : 'off'}>
  <h1>Your men</h1>
  {#if data.back}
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
  {#if !data.men.length && data.walked}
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
    <p class="small">You walk with {data.men.length === 1 ? 'one man' : `${data.men.length} men`}. A grootman starts with at most {data.most}.</p>
    <ul>
      {#each data.men as m (m.mentorshipId)}
        <li><a class="lk-card lk-pad" href="/grootman/{m.mentorshipId}" data-sveltekit-preload-data="off">
          <b>{m.handle}</b>
          <span>Together since {FMT_DAY.format(new Date(m.since))}</span>
          <span>{m.sharedGoals === 0 ? 'No goals shared yet' : `${m.sharedGoals} goal${m.sharedGoals === 1 ? '' : 's'} shared`}{m.toCosign ? ` · ${m.toCosign} to co-sign` : ''}</span>
          {#if m.wroteAt}<span>You last wrote to each other {FMT_DAY.format(new Date(m.wroteAt))}</span>{/if}
          {#if m.tasks}<span>{m.tasks === 1 ? '1 task he is busy with' : `${m.tasks} tasks he is busy with`}</span>{/if}
          {#if m.plan}<span>{m.plan.accepted ? `You talk ${WHEN.format(new Date(m.plan.at))}` : m.plan.mine ? `You suggested ${WHEN.format(new Date(m.plan.at))}` : `He suggested ${WHEN.format(new Date(m.plan.at))}. Say yes, or pick another.`}</span>{/if}
        </a></li>
      {/each}
    </ul>
    <a class="lk-btn wide ghost" href="/grootman/requests">Co-sign requests{waiting ? ` (${waiting} waiting)` : ''}</a>
    {#if !data.away && !data.back}<a class="lk-btn wide ghost" href="/grootman/break">Take a break</a>{/if}
    {#if !data.back}<p><a class="back" href="/grootman/step-back">Step back for good</a></p>{/if}
  {/if}
  {#if data.his}<p><a class="back" href="/grootman/rules">{data.rules === 'read' ? 'Grootman rules' : data.rules === 'changed' ? 'The grootman rules changed: please read them' : 'Please read the grootman rules'}</a></p>
  <p><a class="back" href="/grootman/record">What's recorded about you</a></p>{/if}

  <section class="lk-card lk-pad" aria-labelledby="gm-o">
    <h2 id="gm-o">{data.onCall.title}</h2>
    <p>{data.onCall.note}</p>
    <a class="lk-btn wide" href="/help" data-sveltekit-reload>{data.onCall.label}</a>
  </section>
  <p><a class="back" href="/">Back to the app</a></p>
</main>
</LookPage>

<style>
  .home { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  section { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li a { margin: 0; display: flex; flex-direction: column; gap: 4px; min-height: 48px; color: inherit; text-decoration: none; overflow-wrap: anywhere; font-size: calc(17px * var(--lk-a)); }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
