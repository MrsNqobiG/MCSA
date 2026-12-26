<svelte:options css="injected" />
<!-- PR-01 (F232): the server takes nothing of a professional until he has read this. Loaded only then. What he typed or picked stays with the app and is sent after he reads it. -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { untrack, type ComponentProps } from 'svelte';
  import ProNoticeText from './ProNoticeText.svelte';
  type Got = { ok?: boolean; reason?: string; notice: ComponentProps<typeof ProNoticeText>['notice']; wording: string; changed: string[] };
  let { api, read, close }: { api: (path: string, body?: unknown) => Promise<Got>; read: () => void; close: () => void } = $props();
  let got = $state<Got | null>(null), wrong = $state(''), busy = $state(false), head = $state<HTMLElement>();
  async function load() {
    wrong = ''; busy = true;
    try { const r = await api('/api/expert/notice'); if (r?.ok) got = r; else wrong = 'This could not be loaded. Nothing of yours was sent. Try again.'; }
    catch { wrong = 'Could not reach us. Nothing of yours was sent. Try again.'; }
    busy = false;
  }
  async function done() {
    if (busy || !got) return;
    busy = true; wrong = '';
    try {
      const r = await api('/api/expert/notice', { wording: got.wording });
      if (r?.ok) { read(); return; }
      if (r?.reason === 'words_changed') { await load(); wrong ||= 'These words changed while you were reading. Read them again.'; } else wrong = 'That could not be written down. Try again.';
    } catch { wrong = 'Could not reach us. Try again.'; }
    busy = false;
  }
  $effect(() => { head?.focus(); untrack(load); });
</script>

<div class="lk words">
  <a class="help" href="/help" data-sveltekit-reload tabindex="0">I need help now</a>
  <h1 tabindex="-1" bind:this={head}>Before you send your papers</h1>
  {#if got}<ProNoticeText notice={got.notice} changed={got.changed} />{:else if busy}<p role="status">Loading…<Slow /></p>{/if}
  <p role="alert">{wrong}</p>
  {#if got}<button class="lk-btn wide primary" aria-disabled={busy} onclick={done}>{busy ? 'One moment…' : 'I have read this'}</button>
  {:else if !busy}<button class="lk-btn wide primary" onclick={load}>Try again</button>{/if}
  <button class="lk-btn wide ghost" onclick={close}>Not now</button>
</div>

<style>
  .words { display: flex; flex-direction: column; gap: 0; position: static; overflow: visible; background: none; font-size: calc(16px * var(--lk-a)); }
  .help { display: flex; align-items: center; justify-content: center; min-height: 48px; margin-bottom: 18px; border: 1.5px solid var(--t-text); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font-weight: 700; text-decoration: none; }
  h1 { font: 500 calc(34px * var(--lk-a)) / 1.1 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  p { margin: 10px 0 0; line-height: 1.5; }
  p:empty { margin: 0; }
  button { margin-top: 14px; flex: none; }
</style>
