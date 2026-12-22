<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import MemberCard from '$components/MemberCard.svelte';
  import { mockAdapter } from '$adapters/index';
  import { crisisLines } from '$lib/generated/crisis-lines';
  import { copy } from '$lib/i18n/en';
  import type { HomeData, Mood } from '$contracts/app';

  export let expanded = false;
  let data: HomeData | null = null;
  let selectedMood: Mood | undefined;
  let status = 'loading';
  let toast = '';

  const moods: { value: Mood; label: string }[] = [
    { value: 'heavy', label: 'Heavy' },
    { value: 'low', label: 'Low' },
    { value: 'okay', label: 'Okay' },
    { value: 'good', label: 'Sharp' },
    { value: 'strong', label: 'Strong' }
  ];

  onMount(async () => {
    const result = await mockAdapter.getHome();
    if (result.ok) {
      data = result.data;
      selectedMood = result.data.checkIn.mood;
      status = 'success';
    } else status = 'error';
  });

  async function saveMood(mood: Mood) {
    selectedMood = mood;
    const result = await mockAdapter.saveCheckIn(mood);
    if (result.ok) toast = copy.saved;
    window.setTimeout(() => (toast = ''), 2600);
  }
</script>

<AppShell active="home">
  {#if status === 'loading'}
    <div class="hero"><span class="eyebrow upper">MCSA · SHOW UP</span><h1 class="display">Your seat is here.</h1><p>Loading your circle...</p></div>
  {:else if status === 'error'}
    <div class="empty-state"><h1 class="display">We could not load this moment.</h1><p>Try again when you have a better signal.</p></div>
  {:else if data}
    <section class="hero">
      <span class="eyebrow upper">{data.checkIn.dateLabel}</span>
      <h1 class="display">{expanded ? 'Start where you stand.' : data.member.greeting}</h1>
      <p>{expanded ? 'No performance here. Just one honest move, made at your pace.' : 'A place to check in, find your people, and make one small move.'}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#check-in">Check in <span aria-hidden="true">↘</span></a>
        <a class="btn btn-secondary" href="/majita">Find your people</a>
      </div>
    </section>

    <div class="two-col" id="check-in">
      <section class="card check-in" aria-labelledby="check-in-title">
        <span class="demo-badge">{copy.demo}</span>
        <h2 id="check-in-title" class="display">{data.checkIn.prompt}</h2>
        <div class="mood-row">
          {#each moods as mood}
            <button type="button" class:selected={selectedMood === mood.value} class="mood-button" on:click={() => saveMood(mood.value)} aria-pressed={selectedMood === mood.value}>
              <span>{mood.label}</span>
            </button>
          {/each}
        </div>
        {#if data.checkIn.savedLocally || toast}
          <div class="status-line"><span class="status-dot"></span><span>{copy.saved}</span></div>
        {/if}
      </section>

      <section class="card card-pad" aria-labelledby="next-move-title">
        <div class="card-meta"><span class="upper">THE NEXT MOVE</span><span aria-hidden="true">01</span></div>
        <h2 id="next-move-title" class="card-title">{data.nextMove.label}</h2>
        <p class="card-copy">{data.nextMove.detail}</p>
        <a class="btn btn-quiet" href="/grow" style="margin-top: 1.1rem">Make it small <span aria-hidden="true">↗</span></a>
      </section>
    </div>

    {#if selectedMood === 'heavy'}
      <section class="crisis-panel" style="margin-top: 1rem" aria-labelledby="heavy-day-title">
        <div style="margin-bottom: 1.2rem">
          {#each crisisLines as line}
            <a class="line-card" href={line.href} rel={line.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
              <strong>{line.name}</strong>
              <div class="line-number">{line.number}</div>
              <span class="muted">{line.what} · not yet checked</span>
            </a>
          {/each}
        </div>
        <span class="unsigned">HEAVY-DAY HELP · CLINICIAN-UNSIGNED</span>
        <h2 id="heavy-day-title" class="display" style="margin-top: 1rem">A softer next step.</h2>
        <p>His Net · placeholder until the Net contract is connected.</p>
        <button class="btn btn-secondary" type="button" style="margin-top: 0.75rem" on:click={() => (toast = 'Breathe with me (2 min) is a calm-shell placeholder.')}>Breathe with me (2 min)</button>
      </section>
    {/if}

    <section style="margin-top: 3.4rem" aria-labelledby="nearby-title">
      <div class="section-intro"><div><span class="eyebrow upper">BACK-UP</span><h2 id="nearby-title" class="display">Men in the circle.</h2></div><a class="btn btn-secondary" href="/majita">See Majita</a></div>
      <div class="card card-pad list">
        {#each data.membersNearby as member}
          <div class="list-item"><MemberCard {member} /><span class="list-side">{member.tone === 'ember' ? 'HERE NOW' : 'ON THE FIRE'}</span></div>
        {/each}
      </div>
    </section>

    <section class="card card-pad" style="margin-top: 1rem; background: var(--ink-3);">
      <span class="script" style="font-size: 1.5rem; color: var(--glow)">Pull up a chair.</span>
      <p class="card-copy" style="max-width: 35rem; color: var(--paper)">No man was built to carry it alone. You can show up quietly. You can come back tomorrow.</p>
    </section>
  {/if}
</AppShell>

{#if toast}<div class="toast" role="status">{toast}</div>{/if}
