<!-- K1: where toasts show. One per app shell. role="status" + aria-live polite: read out without stealing focus. -->
<script>
  import { toasts, go, hold, take } from './toast.svelte.js';
  import Icon from '../Icon.svelte';
</script>

<div class="phone lk lk-layer lk-toasts" role="status" aria-live="polite" data-kit="toaster">
  {#each toasts as t (t.id)}
    <!-- svelte-ignore a11y_no_static_element_interactions (nothing to press here: it only waits while he is on it) -->
    <div class="lk-toast" data-kind={t.kind} onpointerenter={() => hold(t.id)} onpointerleave={() => go(t.id)} onfocusin={() => hold(t.id)} onfocusout={() => go(t.id)}>
      <span class="mark" aria-hidden="true"><Icon name={t.kind === 'error' ? 'circle-alert' : t.kind === 'done' ? 'check' : 'info'} size={18} /></span>
      <span>{t.text}</span>
      {#if t.action}<button class="lk-btn sm ghost" onclick={() => take(t)}>{t.action.label}</button>{/if}
    </div>
  {/each}
</div>
