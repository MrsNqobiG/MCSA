<!-- K1: where toasts show. One per app shell. role="status" + aria-live polite: read out without stealing focus. -->
<script>
  import { toasts, dismiss } from './toast.svelte.js';
  import Icon from '../Icon.svelte';
</script>

<div class="phone lk lk-layer lk-toasts" role="status" aria-live="polite" data-kit="toaster">
  {#each toasts as t (t.id)}
    <div class="lk-toast" data-kind={t.kind}>
      <span class="mark" aria-hidden="true"><Icon name={t.kind === 'error' ? 'circle-alert' : t.kind === 'done' ? 'check' : 'info'} size={18} /></span>
      <span>{t.text}</span>
      {#if t.action}<button class="lk-btn sm ghost" onclick={() => { t.action?.run(); dismiss(t.id); }}>{t.action.label}</button>{/if}
    </div>
  {/each}
</div>
