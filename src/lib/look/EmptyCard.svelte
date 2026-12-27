<!-- G102: what EmptyState.svelte draws, with the icon handed in, so Home need not download the icons of every other page. -->
<script>
  /** @type {{ mark: import('svelte').Snippet, text: string, action?: string, cta?: string, onclick?: () => void, href?: string }} */
  let { mark, text, action, cta, onclick, href } = $props();
</script>

<div class="lk-empty" role="status" data-empty>
  <span class="mark" aria-hidden="true">{@render mark()}</span>
  <p>{text}</p>
  {#if cta && onclick}<button class="lk-btn" data-action={action} {onclick}>{cta}</button>{:else if cta && href}<a class="lk-btn" {href} data-sveltekit-reload>{cta}</a>{/if}
</div>

<style>
  .lk-empty { display: flex; flex-direction: column; align-items: center; gap: var(--rel-sm); margin: 24px 16px; padding: 28px 24px; text-align: center; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .mark { width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; background: var(--t-wash); color: var(--w-ember-text); }
  p { max-width: 26ch; font-size: calc(16px * var(--lk-a)); line-height: 1.45; color: var(--t-text); text-wrap: balance; }
</style>
