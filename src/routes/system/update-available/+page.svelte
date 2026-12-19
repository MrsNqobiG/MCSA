<!-- N82 Update available (Gemini batch 20, reviewed 19 Dec 2026). "Reload now" really reloads the page (whether a
     waiting service-worker version takes over on that reload is not verified here). Held on help screens and while typing (?context=help|typing shows those states).
     Not wired yet: the app does not yet detect a waiting update and send him here. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { SYSTEM_RESILIENCE, shouldPromptAppUpdate } from '$lib/system-resilience.js';

  const copy = SYSTEM_RESILIENCE.update;
  const ctx = $derived(page.url.searchParams.get('context') ?? '');
  const decision = $derived(shouldPromptAppUpdate({ onHelpOrCrisisPath: ctx === 'help', isTypingDraft: ctx === 'typing' }));

  function reloadNow() {
    location.reload();
  }
</script>

<svelte:head><title>Update available · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="upd" data-screen-code="N82" data-held={decision.showPrompt ? 'false' : 'true'}>
    {#if decision.showPrompt}
      <h1>{copy.readyTitle}</h1>
      <p class="lede">{copy.readyBody}</p>
      <div class="acts">
        <button type="button" class="lk-btn wide" onclick={reloadNow}>Reload now</button>
        <a class="lk-btn ghost wide" href="/">Later</a>
      </div>
    {:else}
      <h1>{copy.heldTitle}</h1>
      <p class="lede">{decision.reason === 'help' ? copy.heldHelp : copy.heldTyping}</p>
      <a class="lk-btn ghost wide" href="/">Back to the start</a>
    {/if}
  </main>
</LookPage>

<style>
  .upd { display: flex; flex-direction: column; gap: var(--rel-md); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
