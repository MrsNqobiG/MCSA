<!-- G102: what EmptyState.svelte draws, with the icon handed in, so Home need not download the icons of every other page.
     Its style is in look.css (.lk-empty): Home links ten style files at most (first-paint.spec.ts). -->
<script>
  /** @type {{ mark: import('svelte').Snippet, text: string, action?: string, cta?: string, onclick?: () => void, href?: string }} */
  let { mark, text, action, cta, onclick, href } = $props();
</script>

<div class="lk-empty" role="status" data-empty>
  <span class="mark" aria-hidden="true">{@render mark()}</span>
  <p>{text}</p>
  {#if cta && onclick}<button class="lk-btn" data-action={action} {onclick}>{cta}</button>{:else if cta && href}<a class="lk-btn" {href} data-sveltekit-reload>{cta}</a>{/if}
</div>
