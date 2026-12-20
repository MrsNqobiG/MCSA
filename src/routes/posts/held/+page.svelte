<!-- Batch 06 · MJ-09 Post held for a moderator [D].
     Built with LookPage + Icon. Auto-rules are fixed rules, never AI (Δ045).
     Anger/harm-at-home variant uses exact Δ181 draft wording (CLINICIAN-UNSIGNED, no time promised per H17).
     Reviewed 19 Dec: the held state comes from the address (demo) and "Ask for a second look" sends nothing yet, so the
     page is labelled demo and the button's result says it was not sent. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MAJITA_P2, resolveHeldPostReason } from '$lib/majita-part2.js';

  const copy = MAJITA_P2.mj09;
  const info = $derived(resolveHeldPostReason(page.url.searchParams.get('kind')));
  const status = $derived(page.url.searchParams.get('state') ?? 'held');
  const removeReason = $derived((page.url.searchParams.get('reason') ?? '').trim().slice(0, 200));

  let secondLookAsked = $state(false);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="held" data-screen-code="MJ-09" data-hold-kind={info.kind} data-hold-state={status}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>

    <section class="panel highlight" role="status" aria-live="polite">
      {#if status === 'approved'}
        <p class="headline">{copy.approvedNotice}</p>
      {:else if status === 'removed'}
        <p class="headline">{copy.removedNotice}</p>
        {#if removeReason}
          <p class="meta">Reason: {removeReason}</p>
        {/if}
      {:else}
        <p class="headline">{info.message}</p>
        {#if status === 'no_mod'}
          <p class="meta">{copy.noModNotice}</p>
        {/if}
      {/if}
      <p class="meta">
        <Icon name="lock" size={15}/> <span>{copy.visibilityNote}</span>
      </p>
    </section>

    <nav class="acts" aria-label="Post actions">
      {#if info.isAngerHome}
        <a class="lk-btn wide" href="/help" data-sveltekit-reload data-action="mj09.talk">{copy.tapHereLabel}</a>
      {/if}

      {#if status === 'removed'}
        {#if secondLookAsked}
          <p class="status" role="status">Demo only: the second-look request was not sent. Appeals (MS-20) are not connected yet.</p>
        {:else}
          <button
            type="button"
            class="lk-btn wide"
            data-action="mj09.secondLook"
            onclick={() => (secondLookAsked = true)}
          >
            {copy.secondLookLabel}
          </button>
        {/if}
      {:else if status !== 'approved'}
        <a class="lk-btn ghost wide" href="/posts/demo-1/edit">{copy.editLabel}</a>
        <a class="lk-btn ghost wide" href="/posts/demo-1/delete">{copy.deleteLabel}</a>
      {/if}

      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    </nav>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .held { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .headline { margin: 0; font-weight: 700; font-size: calc(16px * var(--lk-a)); line-height: 1.45; color: var(--t-text); }
  .meta { margin: 0; display: flex; align-items: flex-start; gap: 6px; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .status { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 700; }
</style>
