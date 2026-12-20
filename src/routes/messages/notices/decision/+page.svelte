<!-- Batch 08 · MS-19 Decision notice (removal or timeout) [D] (reviewed 19 Dec 2026). Shows what was decided, the
     reason, the length of a timeout, "Help is never affected." and "Ask for a second look" (MS-20, another group's page).
     DEMO ONLY: no moderation-notice store exists yet. Review: the reason and length are no longer taken from the address
     bar (a crafted link could have shown any words as an official MCSA notice); only the kind and a plain room name are. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';

  const copy = MESSAGES_NOTICES.ms19;
  const checkIconProps = { name: 'circle-check', size: 18 };
  const kind = $derived(page.url.searchParams.get('kind') === 'removal' ? 'removal' : 'timeout');
  const roomRaw = $derived((page.url.searchParams.get('room') ?? '').trim());
  const room = $derived(/^[A-Za-z][A-Za-z &'-]{0,39}$/.test(roomRaw) ? roomRaw : 'Fatherhood');
  const reason = 'A room rule about personal details or shaming was broken.';
  const lengthLabel = '⟦OPEN-OPERATOR: default timeout length⟧';
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="dec-notice" data-screen-code="MS-19" data-kind={kind}>
    <p class="lk-label demo-chip" role="note">DEMO DATA — not a real decision</p>
    <h1>{kind === 'removal' ? 'A post was removed' : `Timeout in ${room}`}</h1>

    <section class="panel highlight" role="status">
      <dl class="facts">
        <dt>What was decided</dt>
        <dd>{kind === 'removal' ? `Your post in ${room} was removed by a moderator.` : `Posting in ${room} only is paused.`}</dd>

        {#if kind === 'timeout'}
          <dt>How long</dt>
          <dd>{lengthLabel}</dd>
        {/if}

        <dt>Reason</dt>
        <dd>{reason}</dd>
      </dl>
    </section>

    <p class="help-safe" role="note">
      <span class="ni" aria-hidden="true"><Icon {...checkIconProps}/></span>
      <span>{copy.helpSafeLine}</span>
    </p>

    <div class="acts">
      <a class="lk-btn wide" href="/appeals/new?kind={kind}&room={encodeURIComponent(room)}" data-action="ms19.appeal">
        {copy.secondLookLabel}
      </a>
      <a class="lk-btn ghost wide" href="/help" data-sveltekit-reload>{copy.helpLabel}</a>
      <a class="lk-btn ghost wide" href="/messages/notices">Back to Staff notices</a>
    </div>
  </main>
</LookPage>

<style>
  .dec-notice { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .facts { margin: 0; display: grid; gap: 6px; font-size: calc(15px * var(--lk-a)); }
  .facts dt { font-weight: 700; font-size: calc(12.5px * var(--lk-a)); text-transform: uppercase; letter-spacing: 0.08em; color: var(--t-muted); }
  .facts dd { margin: 0 0 8px; line-height: 1.45; }
  .help-safe { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
