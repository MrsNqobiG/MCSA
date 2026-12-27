<!-- ON-21 Ask the brothers for a new avatar (layout first drafted by Gemini, batch 04; recovered 23 Dec 2026, G49). DEMO: no
     request can be posted. Sending says so, keeps his words in the box, and stores nothing. The picture shown is his own, when
     he is signed in and has picked one. The help offer decides nothing and stays while the words are there. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import { PRESET_KEY } from '$lib/avatar-describe.js';
  import { validateAvatarSelection } from '$lib/avatar-flow.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';

  let description = $state('');
  let reason = $state('');
  let errorText = $state('');
  let tried = $state(false);
  let ready = $state(false);
  let current = $state<ReturnType<typeof validateAvatarSelection>>(null);
  const heavy = $derived(hasHeavyWordsInText(`${description} ${reason}`));

  onMount(async () => {
    ready = true;
    const me = await fetch('/api/me', { signal: AbortSignal.timeout(12_000) }).then((r) => r.json()).catch(() => null);
    const n = me?.avatarRecipe?.[PRESET_KEY];
    if (n !== undefined) current = validateAvatarSelection(n);
  });

  function send(e: SubmitEvent) {
    e.preventDefault();
    tried = false;
    errorText = description.trim().length < 4 ? 'Say how you want your new avatar to look first.' : '';
    tried = !errorText;
  }
</script>

<svelte:head><title>Ask for a do-over · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="over" data-screen-code="ON-21">
    <p class="lk-label demo-chip" role="note">DEMO</p>
    <h1>Ask the brothers for a new avatar</h1>
    <p class="lede">Do-overs aren't working yet, so nobody gets this request. You can change your picture yourself today, as often as you like.</p>
    <a class="lk-btn wide" href="/avatar/gallery">Pick a ready-made one instead</a>
    {#if current}
      <section class="panel now" aria-label="Your avatar now"><img src={current.src} alt="" width="64" height="64" /><p><strong>Your avatar now</strong><br />{current.alt}</p></section>
    {/if}
    <form class="lk-form panel" onsubmit={send} novalidate>
      <Field bind:value={description} label="How should the new one look?" hint="Short beard, glasses, a grey hoodie" name="description" multiline maxlength={240} error={errorText || undefined} />
      <Field bind:value={reason} label="Why a new one? (optional)" name="reason" maxlength={200} />
      {#if heavy}
        <aside class="heavy-offer" data-plain="" aria-label="Help is available">
          <p>Those words sound heavy. Nobody gets what you type here, but real help is one tap away.</p>
          <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
        </aside>
      {/if}
      <button type="submit" class="lk-btn ghost wide" disabled={!ready}>Try the request (demo)</button>
      <p role="status">{tried ? 'Demo only: nothing was posted or kept. Your words are still in the box.' : ''}</p>
    </form>
    <p>When it works, three brothers must say yes within 7 days. Not decided yet: how often you can ask, and who checks a request.</p>
    <p><a class="back" href="/avatar/do-over/vote">See what the brothers would see</a></p>
    <p><a class="back" href="/avatar/do-over/result">See how the answer would look</a></p>
    <p><a class="back" href="/profile/avatar">Back to my avatar</a></p>
  </main>
</LookPage>

<style>
  .over { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .now { flex-direction: row; align-items: center; }
  .now img { flex: none; border-radius: 50%; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 8px; }
  .heavy-offer .help-now { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; color: var(--t-text); text-decoration: underline; }
</style>
