<!-- ST-04 Language [D]. Reviewed 19 Dec 2026 from a Gemini draft (batch 11). Uses the app's own language choice: the
     same key the mock-up runtime keeps and reads at start ('mcsa.lang', wire.js L604: on this phone only, never sent,
     wiped at log-out). Gemini's claims that crisis lines "follow the same language" and that a switch "never clears what
     you are typing" were removed: neither is checked anywhere. Status words come from the generated i18n module, so a
     language with no supplied words says so and isiZulu/isiXhosa say they are not yet checked by a native speaker. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { LOCALES, INCOMPLETE, UNREVIEWED_FOOTNOTE } from '$lib/generated/i18n';

  const LANG_KEY = 'mcsa.lang';
  const nameOf = (id: string) => (id === 'EN' ? 'English' : id);
  const statusOf = (id: string) =>
    id === 'EN' ? 'Complete.' : INCOMPLETE.includes(id) ? 'No words supplied yet: it shows English.' : UNREVIEWED_FOOTNOTE;

  let current = $state('EN');
  let said = $state('');

  onMount(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved && LOCALES.some((l) => l.id === saved)) current = saved;
    } catch { /* storage may be blocked: English */ }
  });

  function pick(id: string) {
    current = id;
    let kept = false;
    try { localStorage.setItem(LANG_KEY, id); kept = true; } catch { /* storage may be blocked */ }
    said = kept
      ? `${nameOf(id)} chosen. Saved on this phone; the app uses it when you open it.`
      : `${nameOf(id)} chosen, but this phone would not keep it.`;
  }
</script>

<svelte:head><title>Language · Settings</title><meta name="description" content="Choose the language Men's Conference SA uses on this phone, and see which ones are not finished yet." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lang-page" data-screen-code="ST-04" data-lang={current}>
    <h1>Language</h1>
    <p class="lede">Kept on this phone only. Missing words show in English.</p>

    <div class="langs" role="radiogroup" aria-label="Language">
      {#each LOCALES as loc (loc.id)}
        <button type="button" class="lang-btn" role="radio" aria-checked={current === loc.id} data-lang-id={loc.id} lang={loc.bcp47} onclick={() => pick(loc.id)}>
          <span class="lname">{nameOf(loc.id)}{current === loc.id ? ' · chosen' : ''}</span>
          <span class="lmeta" lang="en">{statusOf(loc.id)}</span>
        </button>
      {/each}
    </div>
    <p class="said" role="status" aria-live="polite">{said}</p>

    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .lang-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede, .said { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .langs { display: flex; flex-direction: column; gap: 10px; }
  .lang-btn { min-height: 58px; padding: 14px 16px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-align: left; display: flex; flex-direction: column; gap: 4px; cursor: pointer; font: inherit; }
  .lang-btn[aria-checked='true'] { box-shadow: inset 0 0 0 2px var(--w-ember), var(--lk-lift); background: var(--t-wash); }
  .lname { font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  .lmeta { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); line-height: 1.4; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
