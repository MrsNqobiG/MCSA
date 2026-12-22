<!-- F5: one decision about him, said the same way on MS-19 and MJ-06: what, which words, why, until when, and what happened to
     his second look. Never who decided. -->
<script lang="ts">
  import Icon from './Icon.svelte';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';
  import { canAsk, decided, whenSA, type Notice } from '$lib/notices-client';
  let { notice: n }: { notice: Notice } = $props();
  const copy = MESSAGES_NOTICES.ms19;
</script>

<section class="panel" data-notice-state={n.state} aria-label="The decision">
  <dl>
    <dt>What was decided</dt><dd>{decided(n)}</dd>
    {#if n.words}<dt>What you wrote</dt><dd class="words">{n.words}</dd>{/if}
    <dt>Why</dt><dd>{n.reason}{n.note ? ` ${n.note}` : ''}</dd>
    {#if n.until && n.state === 'active'}<dt>Until</dt><dd>{whenSA(n.until)}</dd>{/if}
    <dt>When</dt><dd>{whenSA(n.at)}</dd>
  </dl>
</section>
<p class="safe" role="note"><span class="ni" aria-hidden="true"><Icon name="circle-check" size={18}/></span><span>{copy.helpSafeLine}</span></p>
{#if n.secondLook}
  <a class="lk-btn wide" href="/appeals/outcome?notice={n.id}" data-action="notice.outcome">{n.secondLook.state === 'waiting' ? 'You asked for a second look' : 'See the second look'}</a>
{:else if canAsk(n)}
  <a class="lk-btn wide" href="/appeals/new?notice={n.id}" data-action="notice.appeal">{copy.secondLookLabel}</a>
{/if}

<style>
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  dl { margin: 0; display: grid; gap: 6px; font-size: calc(15px * var(--lk-a)); }
  dt { font-weight: 700; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  dd { margin: 0 0 8px; line-height: 1.45; overflow-wrap: anywhere; }
  .words { white-space: pre-wrap; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); max-height: 40vh; overflow: auto; }
  .safe { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
</style>
