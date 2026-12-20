<!-- Batch 05 · A13 Majita map [B; today's mood layer D].
     Province-level only, zero pins, hidden mood layer until he checks in or taps "Not today" (Δ076).
     National first, provinces only at >=10 check-ins rounded to 5, mood colours always paired with words (Δ200),
     accessible data table [P], and "Heavy day? Help is one tap away" (/help).
     Reviewed 19 Dec: every number is synthetic (no analytics source is connected); whether a mood layer is shown to
     others at all is the open mood-ring question (CLAUDE.md Appendix #3), so this stays a labelled demo. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { aggregateDailyMoodMap, MAJITA_CONFIG, type DailyCheckinSample } from '$lib/majita.js';

  const copy = MAJITA_CONFIG.a13;
  const revealedInUrl = $derived(page.url.searchParams.get('revealed') === '1');
  const isOffline = $derived(
    page.url.searchParams.get('offline') === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );

  // Synthetic daily check-ins for preview only (never real user data)
  const SYNTHETIC_CHECKINS: DailyCheckinSample[] = [
    ...Array.from({ length: 14 }, () => ({ province: 'Gauteng', mood: 'steady' as const })),
    ...Array.from({ length: 11 }, () => ({ province: 'Western Cape', mood: 'okay' as const })),
    ...Array.from({ length: 6 }, () => ({ province: 'KwaZulu-Natal', mood: 'low' as const }))
  ];

  let revealedLocal = $state(false);
  const revealed = $derived(revealedInUrl || revealedLocal);
  const summary = aggregateDailyMoodMap(SYNTHETIC_CHECKINS);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="map" data-screen-code="A13" data-no-pins="true" data-revealed={revealed ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.subtitle}</p>

    {#if isOffline}
      <p class="notice" role="status">{copy.offlineNote}</p>
    {/if}

    {#if !revealed}
      <section class="panel highlight" aria-label="Check in before viewing today's mood layer">
        <p>{copy.hiddenExplain}</p>
        <div class="acts">
          <a class="lk-btn wide" href="/?screen=home&overlay=checkin">{copy.checkinCta}</a>
          <button
            type="button"
            class="lk-btn ghost wide"
            data-action="a13.notToday"
            onclick={() => (revealedLocal = true)}
          >
            {copy.notTodayCta}
          </button>
        </div>
      </section>
    {:else}
      <section class="panel highlight" role="status" aria-live="polite">
        <p class="lk-label">National total today</p>
        <p class="nat">
          {#if summary.nationalRounded !== null}
            About {summary.nationalRounded} brothers checked in across South Africa today
          {:else}
            Too few check-ins nationwide to show a total safely yet
          {/if}
        </p>
        <ul class="mood-list" aria-label="Today's check-ins by mood">
          {#each summary.moodBreakdown as m (m.mood)}
            <li>
              <strong>{m.word}</strong>
              <span>{m.label}</span>
            </li>
          {/each}
        </ul>
      </section>

      <table class="prov-table">
        <caption class="sr-only">Rounded check-in totals by South African province (cells under 10 hidden)</caption>
        <thead>
          <tr>
            <th scope="col">Province</th>
            <th scope="col">Today's check-ins</th>
          </tr>
        </thead>
        <tbody>
          {#each summary.provinces as row (row.province)}
            <tr>
              <th scope="row">{row.province}</th>
              <td class:suppressed={row.suppressed}>{row.label}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}

    <a class="help-bar" href="/help" data-sveltekit-reload>
      <Icon name="circle-alert" size={18}/>
      <span>{copy.helpLine}</span>
    </a>

    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .map { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .nat { font-weight: 700; font-size: calc(17px * var(--lk-a)); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .mood-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
  .mood-list li { padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; gap: 2px; font-size: calc(14px * var(--lk-a)); }
  .mood-list span { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .prov-table { width: 100%; border-collapse: collapse; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); overflow: hidden; }
  .prov-table th, .prov-table td { padding: 12px 14px; text-align: left; font-size: calc(14.5px * var(--lk-a)); line-height: 1.4; border-bottom: 1px solid var(--lk-hair); }
  .prov-table thead th { font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.12em; text-transform: uppercase; color: var(--t-muted); background: var(--t-wash); }
  .prov-table tbody tr:last-child th, .prov-table tbody tr:last-child td { border-bottom: 0; }
  .prov-table td.suppressed { color: var(--t-muted); font-style: italic; }
  .help-bar { min-height: 52px; padding: 12px 16px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 3px 0 0 var(--t-text), var(--lk-lift); color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: none; display: flex; align-items: center; gap: 8px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
