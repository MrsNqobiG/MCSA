<!-- N99 The walk-out (Gemini batch 04 part 1, reviewed 19 Dec 2026). A quiet celebration: no sound plays at all (so
     there is no mute control to pretend with), Skip always visible, "Your first tiny step" -> N100 welcome card.
     Arriving from Help (?from=help) shows no fanfare, only the way back to the numbers. The handle comes from the link
     (?handle=) and is shown only if it is a valid handle; otherwise the line names no one. Nothing stored. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2, validateHandle } from '$lib/onboarding-part2.js';

  const copy = ONBOARDING_P2.n99;
  const check = $derived(validateHandle(page.url.searchParams.get('handle')));
  const handle = $derived(check.ok ? check.handle : '');
  const fromHelp = $derived(page.url.searchParams.get('from') === 'help');
  const cardHref = $derived(handle ? `/welcome/card?handle=${encodeURIComponent(handle)}` : '/welcome/card');
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="walkout" data-screen-code="N99" data-from-help={fromHelp ? 'true' : 'false'}>
    <div class="top-bar">
      <a class="skip" href="/?screen=home" data-action="n99.skip">{copy.skipLabel}</a>
    </div>

    {#if fromHelp}
      <section class="stage" role="status">
        <h1>{copy.title}</h1>
        <p class="body">{copy.fromHelpNotice}</p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        <a class="lk-btn ghost wide" href="/?screen=home">Go to Majita when ready</a>
      </section>
    {:else}
      <section class="stage highlight">
        <span class="emblem" aria-hidden="true"><Icon name="flame" size={32} /></span>
        <h1>{handle ? copy.cheerLine.replace('{handle}', handle) : copy.cheerLineNoHandle}</h1>
        <p class="body">{copy.subLine}</p>
        <a class="lk-btn wide" href={cardHref} data-action="n99.firstStep">{copy.firstStepLabel}</a>
      </section>
    {/if}
  </main>
</LookPage>

<style>
  .walkout { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-bar { display: flex; justify-content: flex-end; }
  .skip { min-height: 48px; padding: 0 8px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
  .stage { padding: 24px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
  .stage.highlight { box-shadow: inset 0 4px 0 var(--w-ember), var(--lk-lift); }
  .stage h1 { overflow-wrap: anywhere; }
  .emblem { width: 56px; height: 56px; border-radius: 50%; background: var(--t-wash); color: var(--w-ember); display: grid; place-items: center; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
</style>
