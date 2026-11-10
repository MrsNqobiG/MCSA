<script lang="ts">
  // L407 — private Firesides: discover, join only after his explicit yes, leave. The tab title never names a Fireside.
  // No member counts. The conversation itself opens inside the app once the room wiring (posts.ts, wire.js) is done:
  // until then this page says so rather than pretend.
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import cfg from '../../../config/firesides.v0.json';

  type F = { id: string; name: string; desc: string; rules: string[]; welcome: string };
  let list = $state<F[]>([]);
  let mine = $state<string[]>([]);
  let phase = $state<'loading' | 'ready' | 'signed_out' | 'error'>('loading');
  let asking = $state<F | null>(null);
  let said = $state('');
  let busy = $state(false);

  async function load() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch('/api/firesides', { signal: ctrl.signal });
      clearTimeout(t);
      if (r.status === 401) { phase = 'signed_out'; return; }
      const j = await r.json();
      list = j.firesides; mine = j.mine; phase = 'ready';
    } catch { phase = 'error'; }
  }
  onMount(load);

  async function post(path: string, body: unknown) {
    busy = true;
    try {
      const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; reason?: string };
    } catch { return { ok: false, reason: 'offline' }; } finally { busy = false; }
  }
  async function join(f: F) {
    const r = await post('/api/firesides/join', { roomId: f.id, consented: true });
    asking = null;
    said = r.ok ? 'You joined. No member outside it can see that you are here.' : r.reason === 'offline' ? 'No connection. Nothing was sent; try again when you have signal.' : 'That did not work. Nothing was saved.';
    await load();
  }
  async function leave(f: F) {
    const r = await post('/api/firesides/leave', { roomId: f.id });
    said = r.ok ? 'You left. Your membership is deleted.' : 'That did not work. You are still in it.';
    await load();
  }
</script>

<svelte:head><title>Firesides · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="fs">
  <h1>Private Firesides</h1>
  <p class="lede">Talk freely with men who share something with you. No other member outside a private Fireside can see that you are in it, and it never shows on your profile.</p>
  <p class="sr" role="status" aria-live="polite">{said}</p>
  {#if said}<p class="said" aria-hidden="true">{said}</p>{/if}

  {#if phase === 'loading'}
    <p role="status">Loading…</p>
  {:else if phase === 'signed_out'}
    <p>Sign in to see the private Firesides. <a href="/signin">Sign in</a></p>
  {:else if phase === 'error'}
    <p role="alert">No connection, so the Firesides can't load. <button type="button" onclick={load}>Try again</button></p>
  {:else if list.length === 0}
    <p class="empty">No private Fireside is open yet. Each one opens once a moderator from that community holds it. The help card is always there: <a href="/help" data-sveltekit-reload>help numbers</a>.</p>
  {:else}
    <ul>
      {#each list as f (f.id)}
        <li>
          <h2>{f.name}</h2>
          <p>{f.desc}</p>
          <details><summary>The rules</summary><ul class="rules">{#each f.rules as r (r)}<li>{r}</li>{/each}</ul></details>
          {#if mine.includes(f.id)}
            <p class="in">You are in this Fireside. The conversation opens in the app once its room wiring is done.</p>
            <button type="button" class="secondary" disabled={busy} onclick={() => leave(f)}>Leave this Fireside</button>
          {:else}
            <button type="button" class="primary" disabled={busy} onclick={() => (asking = f)}>Join this Fireside</button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if asking}
    <div class="ask" role="dialog" aria-modal="true" aria-labelledby="fs-ask">
      <h2 id="fs-ask">Before you join</h2>
      <p>{cfg.consent.wording}</p>
      <div class="row">
        <button type="button" class="primary" disabled={busy} onclick={() => asking && join(asking)}>{cfg.consent.yes}</button>
        <button type="button" class="secondary" onclick={() => (asking = null)}>{cfg.consent.no}</button>
      </div>
    </div>
  {/if}
</main>

<style>
  .fs { max-width: 560px; margin: 0 auto; padding: 12px 16px 32px; display: flex; flex-direction: column; gap: 10px; }
  h1 { font-size: 26px; margin: 8px 0 0; }
  h2 { font-size: 18px; margin: 0; }
  .lede, .empty { color: var(--muted); }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  ul > li { border: 1.5px solid var(--line); border-radius: 14px; padding: 12px 14px; background: var(--white); display: flex; flex-direction: column; gap: 8px; }
  .rules { list-style: disc; padding-left: 20px; gap: 4px; }
  .rules li { border: 0; padding: 0; background: none; }
  summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 600; }
  .primary, .secondary, button { min-height: 48px; padding: 0 16px; border-radius: 14px; font: inherit; font-weight: 700; }
  .primary { background: var(--ink); color: var(--white); border: 0; }
  .secondary, button:not(.primary) { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .ask { border: 2px solid var(--ink); border-radius: 16px; padding: 14px; background: var(--white); }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .said { margin: 0; font-weight: 600; }
</style>
