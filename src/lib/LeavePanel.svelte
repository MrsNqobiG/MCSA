<!-- F36 (ST-23, N36): after "Delete everything": still finding out, or done. Loaded only then. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  let { checking, busy, again, close }: { checking: boolean; busy: boolean; again: () => void; close: () => void } = $props();
  let head = $state<HTMLElement>();
  $effect(() => { void checking; head?.focus(); }); // the button he pressed is gone, and the words changed
</script>

<div class="lk leave">
  <div>
    {#if checking}
      <h1 tabindex="-1" bind:this={head}>Checking if your delete went through</h1>
      <p>We have no clear answer yet. Check again when you have signal.</p>
    {:else}
      <h1 tabindex="-1" bind:this={head}>Done.</h1>
      <p>You're signed out and your data is set to be removed. The help page keeps working.</p>
    {/if}
  </div>
  {#if checking}
    <button class="lk-btn wide" aria-disabled={busy} onclick={() => { if (!busy) again(); }}>{busy ? 'One moment…' : 'Check again'}</button>
    <button class="lk-btn wide ghost" onclick={close}>Close</button>
  {:else}<a class="lk-btn wide" href="/goodbye" data-sveltekit-reload>Go on</a>{/if}
</div>

<style>
  .leave { display: flex; flex-direction: column; gap: 14px; flex: 1; }
  .leave > div { flex: 1; }
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  p { margin: 12px 0 0; line-height: 1.5; }
</style>
