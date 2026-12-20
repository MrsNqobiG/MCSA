<!-- Batch 09 · PF-06 My milestones [D] (reviewed 19 Dec 2026). Shows only reached milestones (nothing for unreached);
     nothing about Help is ever used. DEMO ONLY: the milestones are synthetic; ?empty=1 shows the empty state. The
     "Replay & share" link goes to /milestones/[id], another group's page. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { filterReachedMilestones, PROFILE_SETTINGS } from '$lib/profile-settings.js';

  const copy = PROFILE_SETTINGS.pf06;
  const emptyPreview = $derived(page.url.searchParams.get('empty') === '1');
  const shareIconProps = { name: 'share-2', size: 16 };
  const emptyProps = { icon: 'star', text: copy.emptyText };

  const reached = $derived(
    emptyPreview
      ? []
      : filterReachedMilestones(
          copy.demoMilestones.map((m) => ({ ...m, reached: true, fromHelp: false }))
        )
  );
</script>

<svelte:head><title>{copy.title} · Profile</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="my-miles" data-screen-code="PF-06">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if reached.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
      </section>
    {:else}
      <ul class="list" aria-label="Reached milestones">
        {#each reached as m (m.id)}
          <li class="panel highlight">
            <p class="meta">{m.date}</p>
            <h2 class="mtitle">{m.title}</h2>
            <a class="lk-btn ghost sm share-btn" href="/milestones/{encodeURIComponent(m.id)}">
              <Icon {...shareIconProps}/> <span>Replay &amp; share</span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}

    <p class="small"><a href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>

<style>
  .my-miles { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .mtitle { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 700; }
  .share-btn { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; }
</style>
