<!-- Batch 09 · PF-01 How others see me [P] (reviewed 19 Dec 2026). Switch between "Anyone" and "A crew mate"; each
     visible item says why it shows. Plans, bookings, check-ins and the journal never appear. DEMO ONLY: the profile
     shown is synthetic, not his own (no profile-edit store exists yet). Review: links to the dropped edit page and to a
     settings route outside this group were removed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { buildPublicProfilePreview, PROFILE_SETTINGS, type PreviewAudience } from '$lib/profile-settings.js';

  const copy = PROFILE_SETTINGS.pf01;
  let audience: PreviewAudience = $state('anyone');

  const preview = $derived(
    buildPublicProfilePreview({
      audience,
      handle: 'Member001_demo',
      bio: 'Father of two in Cape Town. Taking things one steady week at a time.',
      province: 'Western Cape',
      languages: ['English', 'isiXhosa'],
      showFiresides: true,
      openFiresides: ['Fatherhood', 'Money & Hustle'],
      strivingVisibility: 'crews',
      strivingPicks: ['Being a more present father', 'Sorting out debt and money']
    })
  );
</script>

<svelte:head><title>{copy.title} · Profile</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="prof-prev" data-screen-code="PF-01" data-audience={audience}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <div class="switch-row" role="group" aria-label="Preview audience">
      <button
        type="button"
        class="chip"
        data-pick-aud="anyone"
        aria-pressed={audience === 'anyone'}
        onclick={() => (audience = 'anyone')}
      >
        Anyone
      </button>
      <button
        type="button"
        class="chip"
        data-pick-aud="crew_mate"
        aria-pressed={audience === 'crew_mate'}
        onclick={() => (audience = 'crew_mate')}
      >
        A crew mate
      </button>
    </div>

    <ul class="list" aria-label="Items visible to this audience">
      {#each preview.visibleItems as item (item.label)}
        <li class="panel highlight">
          <p class="lk-label">{item.label}</p>
          <p class="val">{item.value}</p>
          <p class="meta">{item.why}</p>
        </li>
      {/each}
    </ul>

    <section class="panel" role="note">
      <p class="meta"><strong>Always hidden:</strong> {copy.neverShownNote}</p>
    </section>

    <div class="acts">
      <a class="lk-btn ghost wide" href="/?screen=profile">Back to my profile</a>
    </div>
  </main>
</LookPage>

<style>
  .prof-prev { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .switch-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 6px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .val { margin: 0; font-size: calc(15.5px * var(--lk-a)); font-weight: 600; line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
