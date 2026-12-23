<!-- F36 (ST-23, N36): after "Delete everything": still finding out, or done. Loaded only then. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  let { ask = false, line = '', checking, busy, again, close }: { ask?: boolean; line?: string; checking: boolean; busy: boolean; again: (passphrase?: string) => void; close: () => void } = $props();
  let his = $state(''); // F45: only ever here. It goes with this panel: when he closes it, opens Help or it is sent
  let field = $state<HTMLInputElement>();
  $effect(() => { if (line) field?.focus(); });
  function send(e: SubmitEvent) { e.preventDefault(); if (busy || !his) return; const p = his; his = ''; again(p); }
  let head = $state<HTMLElement>();
  $effect(() => { void checking; void ask; head?.focus(); }); // the button he pressed is gone, and the words changed
</script>

{#if ask}
  <form class="lk leave" onsubmit={send}>
    <div>
      <h1 tabindex="-1" bind:this={head}>Is it you?</h1>
      <p>Type your passphrase to delete everything.</p>
      <label for="leave-pass">Your passphrase</label>
      <input id="leave-pass" type="password" autocomplete="current-password" maxlength="200" bind:value={his} bind:this={field} aria-invalid={line ? 'true' : undefined} aria-describedby="leave-line" />
      <p id="leave-line" role="alert">{line}</p>
      <p>Lost it? <a href="/recover">Use a recovery code</a></p>
    </div>
    <button class="lk-btn wide" aria-disabled={busy || !his}>{busy ? 'One moment…' : 'Delete everything'}</button>
    <button type="button" class="lk-btn wide ghost" onclick={close}>Keep my account</button>
  </form>
{:else}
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
{/if}

<style>
  .leave { display: flex; flex-direction: column; gap: 14px; flex: 1; position: static; overflow: visible; background: none; } /* the panel around it holds the edges */
  .leave > div { flex: 1; }
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  label { display: block; margin-top: 20px; font-weight: 700; }
  input { width: 100%; min-height: 48px; box-sizing: border-box; margin-top: 8px; padding: 12px 14px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; font-size: max(16px, calc(16px * var(--lk-a))); }
  #leave-line:empty { margin: 0; }
  a:not(.lk-btn) { color: inherit; text-decoration: underline; display: inline-flex; align-items: center; min-height: 48px; }
  p { margin: 12px 0 0; line-height: 1.5; }
</style>
