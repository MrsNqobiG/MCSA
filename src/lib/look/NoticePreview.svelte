<!-- F193 (MD-09): what the man will read, before the moderator presses Remove. The words come from the same place as the man's own page
     (decided() and the rule's words), so the two can't differ. It only listens to the form it stands in; the form works without it. -->
<script lang="ts">
  import mod from '../../../config/moderation.v0.json';
  import { decided, type Notice } from '$lib/notices-client';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';
  let { target }: { target: { what: Notice['what']; room: string | null; told: 'yes' | 'demo' | 'already' } } = $props();
  let rule = $state(''), toHim = $state(''), hours = $state(0);
  const reason = $derived(mod.rules.find((r) => r.id === rule)?.words);
  const say = (kind: Notice['kind']) => decided({ kind, state: 'active', what: target.what, room: target.room } as Notice);
  const span = (h: number) => (h < 48 ? `${h} hours` : `${h / 24} days`);
  /** what he typed or picked before the page was ready counts too */
  function follow(el: HTMLElement) {
    const f = el.closest('form')!, read = () => { const d = new FormData(f); rule = String(d.get('rule') ?? ''); toHim = String(d.get('toHim') ?? '').trim(); hours = Number(d.get('timeout') ?? 0); };
    read(); f.addEventListener('input', read); f.addEventListener('change', read);
    return { destroy() { f.removeEventListener('input', read); f.removeEventListener('change', read); } };
  }
</script>

<div class="pre" use:follow data-notice-preview>
  <p><strong>What he will read if you remove it</strong></p>
  {#if target.told === 'demo'}<p>Nobody is told: this is demo content.</p>
  {:else if !reason}<p>Pick the rule to see it.</p>
  {:else if rule === 'other' && !toHim}<p>Write him a line. "It broke a house rule" alone doesn't tell him what to change.</p>
  {:else}
    {#if target.told === 'already'}<p>Nothing new about the removal: it is down already, and he was told then.</p>
    {:else}<p class="his">{say('removal')} {reason}{toHim ? ` ${toHim}` : ''}</p>{/if}
    {#if hours && target.room}<p class="his">{say('timeout')} {reason}{toHim ? ` ${toHim}` : ''} It ends after {span(hours)}.</p>{/if}
    {#if target.told === 'yes' || hours}<p>Under it: "{MESSAGES_NOTICES.ms19.helpSafeLine}" and the button "{MESSAGES_NOTICES.ms19.secondLookLabel}". He never sees who decided, or your own note.</p>{/if}
  {/if}
</div>

<style>
  .pre { display: grid; gap: 6px; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-page); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .pre p { margin: 0; font-size: calc(14px * var(--lk-a)); overflow-wrap: anywhere; }
  .his { padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
</style>
