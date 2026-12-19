<!-- N100 Welcome card, "New Bruuuuu!!" (Gemini batch 04 part 1, reviewed 19 Dec 2026). Shown to him first; nothing posts
     in his name. Posting to the New majita strip is NOT connected (no route for it exists), so the screen says so
     instead of pretending; the outside share uses the phone's own share sheet (or copies the text) and carries no
     handle and no tracking. The handle comes from the link (?handle=) and is shown only if valid; without one the card
     shows a labelled demo handle. Nothing stored. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2, validateHandle } from '$lib/onboarding-part2.js';

  const copy = ONBOARDING_P2.n100;
  const DEMO_HANDLE = 'Member001_demo';
  const check = $derived(validateHandle(page.url.searchParams.get('handle')));
  const handle = $derived(check.ok ? check.handle : DEMO_HANDLE);
  const isDemo = $derived(!check.ok);

  let outsideStatus = $state('');

  async function shareOutside() {
    const text = copy.outsideText;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Men's Conference SA", text });
        outsideStatus = copy.outsideDoneNotice;
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        outsideStatus = copy.outsideCopiedNotice;
        return;
      }
      outsideStatus = copy.outsideFailedNotice;
    } catch {
      // he closed the share sheet, or the phone refused: nothing was shared
      outsideStatus = copy.outsideFailedNotice;
    }
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="wcard" data-screen-code="N100">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <article class="welcome-card" aria-label={copy.spokenCardTitle}>
      <p class="card-title">{copy.cardTitle}</p>
      <p class="handle">@{handle}</p>
      {#if isDemo}<p class="meta" data-demo="">{copy.demoHandleNote}</p>{/if}
    </article>

    <p class="note" role="note">{copy.notConnectedNote}</p>

    <div class="acts">
      <a class="lk-btn wide" href="/?screen=home" data-action="n100.continue">Go to Majita</a>
      <button type="button" class="lk-btn ghost wide" data-action="n100.shareOutside" onclick={shareOutside}>
        <Icon name="share-2" size={16} /> <span>{copy.shareOutsideLabel}</span>
      </button>
    </div>
    <p class="meta" role="status" aria-live="polite">{outsideStatus}</p>
  </main>
</LookPage>

<style>
  .wcard { display: flex; flex-direction: column; gap: var(--rel-md); }
  .welcome-card { padding: 22px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .card-title { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); color: var(--t-text); }
  .handle { margin: 0; font-weight: 700; font-size: calc(17px * var(--lk-a)); color: var(--t-accent); overflow-wrap: anywhere; }
  .note { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
</style>
