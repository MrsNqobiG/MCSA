<!-- U3 (UI audit gap 4): one empty state for every list in the look. An icon, one plain line, and the next step when there
     is one (never a step that does not exist). role="status" so a screen reader hears it when a filter empties the list. -->
<script>
  import Icon from './Icon.svelte';
  /** @type {{ icon: string, text: string, action?: string, cta?: string, onclick?: () => void, href?: string }} */
  let { icon, text, action, cta, onclick, href } = $props();
</script>

<div class="lk-empty" role="status" data-empty>
  <span class="mark" aria-hidden="true"><Icon name={icon} size={26} /></span>
  <p>{text}</p>
  {#if cta && onclick}<button class="lk-btn" data-action={action} {onclick}>{cta}</button>{:else if cta && href}<a class="lk-btn" {href} data-sveltekit-reload>{cta}</a>{/if}
</div>

<style>
  .lk-empty { display: flex; flex-direction: column; align-items: center; gap: var(--rel-sm); margin: 24px 16px; padding: 28px 24px; text-align: center; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .mark { width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; background: var(--t-wash); color: var(--w-ember-text); }
  p { max-width: 26ch; font-size: calc(16px * var(--lk-a)); line-height: 1.45; color: var(--t-text); text-wrap: balance; }
</style>
