<!-- ON-27 18+ confirmation (Gemini batch 03, reviewed 19 Dec 2026). AGE_POLICY is 18_PLUS (CLAUDE.md §3.6).
     HelpLink first and outside LookPage: help is reachable before any gate. Two plain links, no form: works with
     JavaScript off, and stores nothing either way. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_CONFIG, resolveAgeChoice } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on27;
  const nextParam = $derived(page.url.searchParams.get('next'));
  const adultTarget = $derived(resolveAgeChoice('18_plus', nextParam).nextHref);
  const under18Target = resolveAgeChoice('under_18').nextHref;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="Men's Conference SA is for men 18 and over. The help numbers stay open to anyone, of any age, right now." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="age" data-screen-code="ON-27">
    <p class="lk-label">Age check</p>
    <h1>{copy.statement}</h1>
    <p class="lede">{copy.detail}</p>

    <nav class="acts" aria-label="Age confirmation">
      <a class="lk-btn wide" href={adultTarget} data-action="on27.adult">
        {copy.confirmLabel}
      </a>
      <a class="lk-btn ghost wide" href={under18Target} data-action="on27.under18">
        {copy.under18Label}
      </a>
    </nav>

    <aside class="help-note" aria-label="Immediate help">
      <span class="ni" aria-hidden="true"><Icon name="info" size={18}/></span>
      <div>
        <p>{copy.helpBeforeGateNote}</p>
        <a class="help-cta" href="/help" data-sveltekit-reload>Open the help numbers</a>
      </div>
    </aside>

    <p class="small"><a href="/" data-sveltekit-reload>Back to start</a></p>
  </main>
</LookPage>

<style>
  .age { display: flex; flex-direction: column; gap: var(--rel-md); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .help-note { display: flex; gap: 10px; align-items: flex-start; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; color: var(--t-text); }
  .help-note p { margin: 0 0 6px; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .help-note .help-cta { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
