<!-- Batch 07 · N88 Start a crew [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast, Icon).
     Defaults guide model to "Trained member rotating, with a grootman as backup" (Δ085);
     requires approval; invites unlock shared actions only (Δ006).
     Reviewed 19 Dec: no crew-request store or API exists, so the page is labelled demo and Send says nothing was sent.
     The plain-text localStorage draft and the approved/declined states read from the address bar were removed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import {
    GUIDE_CHOICES,
    validateStartCrewRequest,
    type GuideChoice
  } from '$lib/crews-live.js';

  const cfg = CREWS_COMMUNITY.crews;
  const infoIconProps = { name: 'info', size: 18 };

  let name = $state('');
  let themeId = $state(cfg.themes[0].id);
  let language = $state(cfg.languages[0]);
  let time = $state(cfg.times[0]);
  let value = $state(cfg.charterRules.join('\n'));
  let guideChoice: GuideChoice = $state('rotating_with_grootman_backup');
  let errorText = $state('');
  let submitted = $state(false);
  let offline = $state(false);

  const charterFieldProps = $derived({
    name: 'crewCharter',
    label: 'Crew charter',
    hint: 'Pre-filled with the MCSA crew charter — adjust if your crew needs anything extra.',
    multiline: true,
    maxlength: 600,
    required: true,
    error: errorText || undefined
  });

  let mounted = $state(false);
  onMount(() => {
    mounted = true;
    offline = navigator.onLine === false;
  });

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    errorText = '';
    const check = validateStartCrewRequest({
      name,
      themeId,
      language,
      time,
      charter: value,
      guideChoice
    });
    if (!check.ok) {
      errorText =
        check.reason === 'charter_too_short'
          ? 'Include a short charter (at least 10 characters).'
          : 'Use 3 to 40 letters, numbers, spaces, or dashes for the crew name.';
      return;
    }
    submitted = true;
    toast(offline ? 'No signal: nothing was sent.' : 'Demo only: your crew request was not sent.', { kind: 'info' });
  }
</script>

<svelte:head><title>Start a crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="start-crew" data-screen-code="N88">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Start a crew</h1>
    <p class="lede">
      Propose a 5 to 8 man crew. Every new crew opens once a trained crew guide or moderator agrees to hold it.
    </p>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon {...infoIconProps}/></span>
      <span>Invites from a new crew unlock shared actions only (like starting a huddle, Δ006). Grootman backup rules sit under the §12.6 design stop.</span>
    </p>

    {#if submitted}
      <section class="panel highlight" role="status" aria-live="polite" data-start-status="demo-not-sent">
        <p class="body"><strong>Demo only: nothing was sent.</strong> When this is connected, a trained crew guide or moderator must agree to hold a new crew before it opens.</p>
        <a class="lk-btn wide" href="/crews">Back to Crews home</a>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSubmit} novalidate>
        <label class="lab" for="n88-name">Crew name</label>
        <input id="n88-name" name="crewName" maxlength={40} required bind:value={name}/>

        <fieldset class="grp">
          <legend>Theme</legend>
          <div class="chips">
            {#each cfg.themes as t (t.id)}
              <button type="button" class="chip" aria-pressed={themeId === t.id} onclick={() => (themeId = t.id)}>
                {t.label}
              </button>
            {/each}
          </div>
        </fieldset>

        <fieldset class="grp">
          <legend>Language</legend>
          <div class="chips">
            {#each cfg.languages as lang (lang)}
              <button type="button" class="chip" aria-pressed={language === lang} onclick={() => (language = lang)}>
                {lang}
              </button>
            {/each}
          </div>
        </fieldset>

        <fieldset class="grp">
          <legend>Weekly huddle time</legend>
          <div class="chips">
            {#each cfg.times as tm (tm)}
              <button type="button" class="chip" aria-pressed={time === tm} onclick={() => (time = tm)}>
                {tm}
              </button>
            {/each}
          </div>
        </fieldset>

        <fieldset class="grp">
          <legend>Who guides this crew? (Δ085)</legend>
          <div class="chips">
            {#each GUIDE_CHOICES as g (g.id)}
              <button
                type="button"
                class="chip"
                data-guide-choice={g.id}
                aria-pressed={guideChoice === g.id}
                onclick={() => (guideChoice = g.id as GuideChoice)}
              >
                {g.label}
              </button>
            {/each}
          </div>
        </fieldset>

        <Field bind:value {...charterFieldProps}/>
        <button type="submit" class="lk-btn wide" disabled={!mounted}>Send</button>
      </form>
    {/if}

    <p class="small"><a href="/crews">Back to Crews home</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .start-crew { display: flex; flex-direction: column; gap: var(--rel-md); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .lab { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  input { min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 500 calc(15.5px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 8px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.25 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
</style>
