<!-- ON-08 Make it easier to read and hear, the onboarding step (Gemini batch 03 part 3, reviewed 19 Dec 2026).
     Gemini's version kept a second, separate set of settings that the rest of the app never read; this step now shows
     the app's one accessibility panel (AccessSettings, N31, the same one /access uses), so a choice made here is the
     choice everywhere. Kept on this phone only (addendum v3.4 D4). Done returns only to a page of ours (?back=). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import AccessSettings from '$lib/AccessSettings.svelte';
  import { validateReturnTarget } from '$lib/onboarding.js';

  const backTarget = $derived(validateReturnTarget(page.url.searchParams.get('back'), '/'));
  function done() {
    location.href = backTarget;
  }
</script>

<svelte:head><title>Make it easier to read and hear · Men's Conference SA</title><meta name="description" content="Make Men's Conference SA easier to read or hear. Each change works straight away and stays on this phone." /></svelte:head>

<HelpLink />
<LookPage>
  <main class="on08" data-screen-code="ON-08">
    <AccessSettings onDone={done} first={true} />
    <p class="skip"><a href={backTarget}>Skip, I'm fine</a></p>
  </main>
</LookPage>

<style>
  .skip a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
