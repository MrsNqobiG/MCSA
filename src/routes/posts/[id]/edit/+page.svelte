<!-- Batch 06 · MJ-12 Edit post [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast).
     Honest "Edited" marker, deterministic heavy-words pre-sort, keeps text on error.
     Reviewed 19 Dec: there is no edit endpoint yet (/api/posts has POST only) and this page loads demo posts only, so Save
     says nothing was changed. Editing real posts is listed for the operator / Crisis team (an API with its pre-sort). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { POSTS_RALLY_WINS, validatePostEdit } from '$lib/posts-rally-wins.js';

  let { data } = $props();
  const post = $derived(data.post);
  const copy = POSTS_RALLY_WINS.mj12;

  // G64: his post is in the box from the start, never written into it once the code runs: that wiped anything he had
  // already changed on a slow phone. (A different post starts again from its own text.)
  let value = $derived(post.body);
  let errorText = $state('');
  let saved = $state(false);

  const heavyWords = $derived(hasHeavyWordsInText(value));
  const fieldProps = $derived({
    name: 'postBody',
    label: copy.fieldLabel,
    multiline: true,
    maxlength: POSTS_RALLY_WINS.maxPostLength,
    required: true,
    error: errorText || undefined
  });

  function handleSave(event: SubmitEvent) {
    event.preventDefault();
    errorText = '';
    const check = validatePostEdit({ body: value });
    if (!check.ok) {
      errorText =
        check.reason === 'too_long'
          ? `Keep your post under ${POSTS_RALLY_WINS.maxPostLength} characters.`
          : 'Write your post text before saving.';
      return;
    }
    saved = true;
    toast('Demo only: nothing was changed.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="edit-post" data-screen-code="MJ-12">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <form class="lk-form panel" onsubmit={handleSave} novalidate>
      <Field bind:value {...fieldProps}/>

      {#if heavyWords}
        <aside class="heavy-offer" data-plain="" aria-label="Help is available">
          <p>{copy.heavyNotice}</p>
          <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
        </aside>
      {/if}

      <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.saveLabel}</button>
      <a class="lk-btn ghost wide" href="/posts/{post.id}?mine=1">{copy.cancelLabel}</a>
    </form>

    {#if saved}
      <p class="status" role="status" aria-live="polite">Demo only: nothing was changed. Editing posts is not connected yet.</p>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .edit-post { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .status { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 700; }
</style>
