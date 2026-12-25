<!-- MS-20 "Ask for a second look" (Gemini batch 08, reviewed 19 Dec 2026). NOT CONNECTED: no appeals API exists in this
     branch, so nothing is sent and the Send button stays off and says why (Gemini's version toasted "sent" for nothing).
     A decision about a help or distress item is never an enforcement decision and has no appeal (?kind=crisis). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field } from '$lib/look/kit/index.js';

  const REASONS = [
    'My words were misunderstood in context',
    'The room rule given does not match what I wrote',
    'I edited or removed the part that crossed the line'
  ] as const;

  const isCrisis = $derived(page.url.searchParams.get('kind') === 'crisis');
  let picked: string[] = $state([]);
  let note = $state('');

  function toggle(r: string) {
    picked = picked.includes(r) ? picked.filter((x) => x !== r) : [...picked, r];
  }
</script>

<svelte:head><title>Ask for a second look · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="appeal-new" data-screen-code="MS-20" data-connected="false" data-crisis-exempt={isCrisis ? 'true' : 'false'}>
    <h1>Ask for a second look</h1>
    {#if isCrisis}
      <section class="panel">
        <p class="body">Nothing here was a punishment, so there is nothing to appeal. Help stays open.</p>
        <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
      </section>
    {:else}
      <p class="lede">You think a moderator got a decision wrong. Tell us why, and a different moderator should look at it again.</p>
      <p class="notice" role="note"><strong>Not connected yet.</strong> Sending a second-look request is not built, so nothing on this page leaves your phone.</p>
      <form class="panel" onsubmit={(e) => e.preventDefault()}>
        <fieldset class="grp">
          <legend>Why? (optional)</legend>
          <div class="chips">
            {#each REASONS as r (r)}
              <button type="button" class="chip" aria-pressed={picked.includes(r)} onclick={() => toggle(r)}>{r}</button>
            {/each}
          </div>
        </fieldset>
        <Field bind:value={note} name="appealNote" label="A short note (optional)" hint="Up to 400 characters." multiline maxlength={400} />
        <button type="submit" class="lk-btn wide" disabled>Send (not connected yet)</button>
        <a class="lk-btn ghost wide" href="/">Back to the start</a>
      </form>
    {/if}
  </main>
</LookPage>

<style>
  .appeal-new { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 14px; }
  .body, .notice { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .notice { padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-direction: column; gap: 8px; }
  .chip { min-height: 48px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--t-text); }
  .chip[aria-pressed='true']::after { content: ' (picked)'; font-weight: 400; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
