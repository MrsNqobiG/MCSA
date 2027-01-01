<!-- N32 (L1116): one switch for each kind of notification. Off means the line is never written, not only hidden. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import SwitchRow from './SwitchRow.svelte';
  import { read, send } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import cfg from '../../../config/notification-kinds.v0.json';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading'), off = $state<string[]>([]), busy = $state(''), said = $state(''), failed = $state('');
  async function load() {
    view = 'loading';
    const r = await read(fetch, '/api/notifications/kinds');
    if (r.state === 'ok') off = r.body.off as string[];
    view = r.state === 'ok' || r.state === 'signed_out' ? r.state : 'error';
  }
  onMount(() => { void load(); });

  async function flip(k: { id: string; label: string }) {
    if (busy) return;
    busy = k.id; said = failed = '';
    const on = off.includes(k.id), r = await send(fetch, 'POST', '/api/notifications/kinds', { kind: k.id, on });
    if (r.ok) { off = on ? off.filter((x) => x !== k.id) : [...off, k.id]; said = `Saved. ${k.label}: ${on ? 'on' : 'off'}.`; }
    else failed = whyNot(`Couldn't save that for ${k.label}.`, r.reason);
    busy = '';
  }
</script>

{#if view === 'loading'}<p role="status" class="lk-wait">Getting your choices…</p>
{:else if view === 'error'}
  <p role="status">Couldn't get your choices just now. Nothing was changed.</p>
  <button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>
{:else if view === 'ok'}
  <div class="rows">{#each cfg.kinds as k (k.id)}<SwitchRow id={k.id} label={k.label} detail={k.detail} on={!off.includes(k.id)} saving={busy === k.id} locked={busy !== ''} flip={() => flip(k)} />{/each}</div>
{/if}
<p class="tell" role="status" aria-live="polite">{said}</p>
{#if failed}<p class="err" role="alert">{failed}</p>{/if}

<style>
  .rows { border-bottom: 1px solid var(--lk-hair); }
  p { margin: 0; }
  .tell { min-height: 1.4em; font-weight: 700; }
  .err { font-weight: 700; }
</style>
