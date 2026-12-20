<!-- Batch 07 · N87 Join a crew: theme -> language -> time [D].
     Built with LookPage and the kit (Toaster, toast).
     Rule-based matching only (zero profiling); Δ084 no-match line + open crews + Start one fallback.
     Reviewed 19 Dec: no wait-list exists yet, so a no-match no longer claims he is on one. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY, DEMO_CREWS, matchOpenCrew } from '$lib/crews-community.js';

  const cfg = CREWS_COMMUNITY.crews;

  let themeId = $state(cfg.themes[0].id);
  let language = $state(cfg.languages[0]);
  let time = $state(cfg.times[0]);
  let province = $state(cfg.provinces[0]);
  let ranMatch = $state(false);

  const matchResult = $derived(
    matchOpenCrew(DEMO_CREWS, { themeId, language, time, province })
  );

  function runMatch() {
    ranMatch = true;
    if (matchResult.matched) {
      toast(`Rule-based match (demo crews): ${matchResult.matched.name}.`, { kind: 'info' });
    } else {
      toast(cfg.noMatchLine, { kind: 'info' });
    }
  }
</script>

<svelte:head><title>Join a crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-join" data-screen-code="N87">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Join a crew</h1>
    <p class="lede">Matched only on what you pick below — zero profiling. Crews stay small (5 to 8 brothers).</p>

    <section class="panel" aria-label="Crew preferences">
      <fieldset class="grp">
        <legend>1. Theme</legend>
        <div class="chips">
          {#each cfg.themes as t (t.id)}
            <button
              type="button"
              class="chip"
              aria-pressed={themeId === t.id}
              onclick={() => (themeId = t.id)}
            >
              {t.label}{t.sensitive ? ' · Sensitive' : ''}
            </button>
          {/each}
        </div>
      </fieldset>

      <fieldset class="grp">
        <legend>2. Language</legend>
        <div class="chips">
          {#each cfg.languages as lang (lang)}
            <button
              type="button"
              class="chip"
              aria-pressed={language === lang}
              onclick={() => (language = lang)}
            >
              {lang}
            </button>
          {/each}
        </div>
      </fieldset>

      <fieldset class="grp">
        <legend>3. Weekly huddle time</legend>
        <div class="chips">
          {#each cfg.times as tm (tm)}
            <button
              type="button"
              class="chip"
              aria-pressed={time === tm}
              onclick={() => (time = tm)}
            >
              {tm}
            </button>
          {/each}
        </div>
      </fieldset>

      <fieldset class="grp">
        <legend>4. Province</legend>
        <div class="chips">
          {#each cfg.provinces as prov (prov)}
            <button
              type="button"
              class="chip"
              aria-pressed={province === prov}
              onclick={() => (province = prov)}
            >
              {prov}
            </button>
          {/each}
        </div>
      </fieldset>

      <p class="meta">{cfg.notAdviceNote}</p>

      <button type="button" class="lk-btn wide" data-action="n87.match" onclick={runMatch}>
        Match me
      </button>
    </section>

    {#if ranMatch}
      <section class="panel highlight" role="status" aria-live="polite" data-match-box="true">
        {#if matchResult.matched}
          <h2>Matched by your choices</h2>
          <p class="body"><strong>{matchResult.matched.name}</strong></p>
          <p class="meta">
            {matchResult.matched.themeLabel} · {matchResult.matched.language} · {matchResult.matched.time} · {matchResult.matched.guideType}
          </p>
          <a class="lk-btn wide" href="/crews/charter?crew={encodeURIComponent(matchResult.matched.id)}">
            Read charter &amp; join
          </a>
        {:else}
          <h2>No match yet</h2>
          <p class="body" data-waitlist="true">{matchResult.waitlistLine} (Demo: the wait-list is not connected yet, so you were not added to it.)</p>
          <div class="acts">
            <a class="lk-btn wide" href="/crews/browse">Browse open crews</a>
            <a class="lk-btn ghost wide" href="/crews/start">Start one</a>
          </div>
        {/if}
      </section>
    {/if}

    <div class="acts">
      <a class="lk-btn ghost wide" href="/crews/browse">Browse open crews instead</a>
      <a class="lk-btn ghost wide" href="/crews/browse#code">I have a code</a>
    </div>
  </main>
</LookPage>
<Toaster/>

<style>
  .crew-join { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 6px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.25 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
