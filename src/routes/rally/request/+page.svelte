<!-- Batch 06 · MJ-15 Ask for a rally [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast, Icon).
     Always asks the post author for explicit yes before any rally opens; never allowed on crisis tickets.
     Reviewed 19 Dec: demo only — the ask is not sent (the real rally switch is the author's own, /api/rally/[postId]),
     so the page is labelled demo and says nothing was sent. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { POSTS_RALLY_WINS, validateRallyRequest } from '$lib/posts-rally-wins.js';

  const copy = POSTS_RALLY_WINS.mj15;
  const icon18 = { size: 18 };
  const handle = $derived(
    (page.url.searchParams.get('handle') ?? 'Member001_demo').trim().slice(0, 24) || 'Member001_demo'
  );

  let value = $state('');
  let sent = $state(false);

  const fieldProps = {
    name: 'rallyNote',
    label: copy.noteLabel,
    multiline: true,
    maxlength: 240
  };

  function handleSend(event: SubmitEvent) {
    event.preventDefault();
    const res = validateRallyRequest({ note: value });
    if (!res.ok) return;
    sent = true;
    toast('Demo only: nothing was sent.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="rally-req" data-screen-code="MJ-15">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon name="lock" {...icon18}/></span>
      <span>{copy.consentRule.replace('{handle}', handle)}</span>
    </p>

    <section class="panel" aria-labelledby="mj15-prev-h">
      <h2 id="mj15-prev-h">{copy.previewHeading.replace('{handle}', handle)}</h2>
      <p class="preview">“{copy.previewLine}”</p>
    </section>

    {#if sent}
      <section class="panel highlight" role="status" aria-live="polite">
        <p><strong>Demo only: nothing was sent to @{handle}.</strong> When this is connected, the rally opens only if he says yes.</p>
        <a class="lk-btn wide" href="/rally/confirm?mode=consent&handle={encodeURIComponent(handle)}">
          Preview author consent screen (MJ-16)
        </a>
        <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSend} novalidate>
        <Field bind:value {...fieldProps}/>
        <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.sendLabel.replace('{handle}', handle)}</button>
      </form>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .rally-req { display: flex; flex-direction: column; gap: var(--rel-md); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .preview { margin: 0; padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; font-weight: 600; }
</style>
