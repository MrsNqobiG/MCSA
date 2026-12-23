<svelte:options css="injected" />
<!-- M6: the report he files, loaded when he taps Report (F46, to keep Majita light). What he typed and what came of it are on `rep`, so a look at Help loses nothing. -->
<script lang="ts">
  import { fileReport } from './report-client';
  type Rep = { kind: Parameters<typeof fileReport>[1]; ref: string; roomId?: string | null; words?: string; wrong?: string; got?: { line: string; waits: boolean } };
  let { rep, who, close }: { rep: Rep | 'demo'; who: string; close: () => void } = $props();
  let busy = $state(false), head = $state<HTMLElement>();
  const got = $derived(rep === 'demo' ? undefined : rep.got);
  $effect(() => { void got; head?.focus(); });
  async function send() {
    if (busy || rep === 'demo') return;
    const his = rep;
    busy = true; his.wrong = '';
    try {
      const r = await fileReport(fetch, his.kind, his.ref, his.roomId ?? null, his.words?.trim() || null, who);
      if (r.state === 'sent' || r.state === 'waits') his.got = { line: r.line, waits: r.state === 'waits' }; else his.wrong = r.line;
    } catch { his.wrong = 'Could not reach us. Try again — the help page still works.'; }
    busy = false;
  }
</script>

<div class="lk report">
  {#if rep === 'demo'}
    <div>
      <h1 tabindex="-1" bind:this={head}>This is demo content.</h1>
      <p>Nothing here was written by a real person, so there is nothing to report. On real posts this button reaches a moderator.</p>
    </div>
    <button class="lk-btn wide primary" onclick={close}>Sharp</button>
  {:else if got}
    <div role="status">
      <h1 tabindex="-1" bind:this={head}>{got.waits ? 'Kept on this phone.' : 'Received.'}</h1>
      <p>{got.line}</p>
    </div>
    <button class="lk-btn wide primary" onclick={close}>Sharp</button>
  {:else}
    <div>
      <h1 tabindex="-1" bind:this={head}>Report this?</h1>
      <p>Room moderators see reports, not rooms.</p>
      <p>Say what's wrong if you want to. Nothing you write here is shown to anyone but a moderator.</p>
      <label for="report-words">Your words (optional)</label>
      <input id="report-words" maxlength="300" bind:value={rep.words} />
      <p role="alert">{rep.wrong ?? ''}</p>
    </div>
    <button class="lk-btn wide primary" aria-disabled={busy} onclick={send}>{busy ? 'One moment…' : 'Send report'}</button>
    <button class="lk-btn wide ghost" onclick={close}>Cancel</button>
  {/if}
</div>

<style>
  .report { display: flex; flex-direction: column; gap: 14px; flex: 1; position: static; overflow: visible; background: none; } /* the panel around it holds the edges */
  .report > div { flex: 1; }
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  p { margin: 12px 0 0; line-height: 1.5; }
  p:empty { margin: 0; }
  label { display: block; margin-top: 20px; font-weight: 700; }
  input { width: 100%; min-height: 48px; box-sizing: border-box; margin-top: 8px; padding: 12px 14px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; font-size: max(16px, calc(16px * var(--lk-a))); }
</style>
