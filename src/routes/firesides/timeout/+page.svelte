<!-- Batch 06 · MJ-06 Timeout notice [D].
     One Fireside only; bans go to staff; NEVER blocks help.
     Shows visible reason, duration (default length OPEN), and "Ask for a second look" -> MS-20.
     Reviewed 19 Dec: the timeout shown comes from the address (demo) and the second-look button sends nothing yet,
     so the page is labelled demo and the appeal state says it was not sent. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MAJITA_P2, resolveTimeoutNotice } from '$lib/majita-part2.js';

  const copy = MAJITA_P2.mj06;
  const model = $derived(
    resolveTimeoutNotice({
      roomName: page.url.searchParams.get('room') ?? 'Fatherhood',
      untilLabel: page.url.searchParams.get('until') ?? '',
      reason: page.url.searchParams.get('reason') ?? '',
      state: page.url.searchParams.get('state') ?? 'active'
    })
  );
  const isOffline = $derived(
    page.url.searchParams.get('offline') === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );

  let appealedLocal = $state(false);
  const effectiveState = $derived(appealedLocal ? 'appealed' : model.state);
</script>

<svelte:head><title>{copy.title} · {model.roomName}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="timeout" data-screen-code="MJ-06" data-timeout-state={effectiveState}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead.replace('{room}', model.roomName)}</p>

    {#if isOffline}
      <p class="notice" role="status">{copy.offlineNote}</p>
    {/if}

    <section class="panel highlight" role="status" aria-live="polite">
      {#if effectiveState === 'ended'}
        <p><strong>{copy.endedStatus.replace('{room}', model.roomName)}</strong></p>
      {:else}
        <dl class="facts">
          <dt>Fireside paused</dt>
          <dd>{model.roomName} (this Fireside only)</dd>
          <dt>Until</dt>
          <dd>{model.untilLabel}</dd>
          <dt>Reason</dt>
          <dd>{model.reason}</dd>
        </dl>
      {/if}
    </section>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon name="circle-check" size={18}/></span>
      <span>{copy.helpSafeNote}</span>
    </p>

    {#if effectiveState === 'appealed'}
      <section class="panel" role="status">
        <p><strong>Demo only: the second-look request was not sent.</strong> Appeals (MS-20) are not connected yet.</p>
      </section>
    {:else if effectiveState === 'active'}
      <button
        type="button"
        class="lk-btn wide"
        data-action="mj06.appeal"
        onclick={() => (appealedLocal = true)}
      >
        {copy.appealCta}
      </button>
      <p class="meta">{copy.appealNote}</p>
    {/if}

    <nav class="acts" aria-label="Other options">
      <a class="lk-btn ghost wide" href="/help" data-sveltekit-reload>Open the offline help card</a>
      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    </nav>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .timeout { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .facts { margin: 0; display: grid; gap: 6px; font-size: calc(14.5px * var(--lk-a)); }
  .facts dt { font-weight: 700; color: var(--t-muted); font-size: calc(12.5px * var(--lk-a)); text-transform: uppercase; letter-spacing: 0.08em; }
  .facts dd { margin: 0 0 6px; color: var(--t-text); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
