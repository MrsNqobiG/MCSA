<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  // L407 — private Firesides: discover, join only after his explicit yes, leave. The tab title never names a Fireside.
  // No member counts. L415: members read and write the conversation here.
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
  // L415: the conversation, for members only (the server refuses anyone else). Sent means the server said so; nothing
  // is kept on the phone yet, so with no signal it says "not sent" and the words stay in the box.
  type P = { id: string; body: string; handle: string; mine: boolean };
  let open = $state('');
  let posts = $state<P[]>([]);
  let threadPhase = $state<'loading' | 'ready' | 'error'>('loading');
  let draft = $state('');
  // F-08: the server sends one page of the newest posts, newest first, and a cursor to older ones. Shown as a
  // conversation (oldest at the top); "Show older posts" puts the next page above.
  let older = $state<string | null>(null);
  let olderPhase = $state<'idle' | 'loading' | 'error'>('idle');
  async function fetchPage(roomId: string, before: string | null): Promise<{ posts: P[]; next: string | null }> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/posts${before ? `?before=${encodeURIComponent(before)}` : ''}`, { signal: ctrl.signal });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      return { posts: [...j.posts].reverse(), next: j.next ?? null };
    } finally { clearTimeout(t); }
  }
  async function openThread(f: F) {
    open = f.id; threadPhase = 'loading'; olderPhase = 'idle';
    try {
      const page = await fetchPage(f.id, null);
      posts = page.posts; older = page.next; threadPhase = 'ready';
    } catch { threadPhase = 'error'; }
  }
  async function showOlder(f: F) {
    if (!older) return;
    olderPhase = 'loading';
    try {
      const page = await fetchPage(f.id, older);
      const have = new Set(posts.map((p) => p.id));
      posts = [...page.posts.filter((p) => !have.has(p.id)), ...posts]; older = page.next; olderPhase = 'idle';
    } catch { olderPhase = 'error'; }
  }
  async function send(f: F) {
    const body = draft.trim();
    if (!body) return;
    const r = await post('/api/posts', { roomId: f.id, body });
    if (r.ok) { draft = ''; said = 'Sent to the Fireside.'; await openThread(f); }
    else said = r.reason === 'offline' ? 'Not sent: no connection. Your words are still in the box.' : 'Not sent. Your words are still in the box.';
  }
  async function report(postId: string, roomId: string) {
    const r = await post('/api/reports', { kind: 'post', ref: postId, roomId });
    said = r.ok ? 'Reported. A moderator will look at it.' : 'The report did not go through. Try again.';
  }
  async function leave(f: F) {
    const r = await post('/api/firesides/leave', { roomId: f.id });
    said = r.ok ? 'You left. Your membership is deleted.' : 'That did not work. You are still in it.';
    await load();
  }
</script>

<svelte:head><title>Firesides · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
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
            {#if open !== f.id}
              <button type="button" class="primary" onclick={() => openThread(f)}>Open the conversation</button>
            {:else}
              <section class="thread" aria-labelledby="fs-thread-{f.id}">
                <h3 id="fs-thread-{f.id}">The conversation</h3>
                {#if threadPhase === 'loading'}<p role="status">Loading…</p>
                {:else if threadPhase === 'error'}<p role="alert">No connection, so the conversation can't load. <button type="button" onclick={() => openThread(f)}>Try again</button></p>
                {:else}
                  {#if posts.length === 0}<p class="empty">{f.welcome} Be the first to say howzit.</p>{/if}
                  {#if older}
                    <button type="button" class="secondary" data-older-posts disabled={olderPhase === 'loading'} onclick={() => showOlder(f)}>{olderPhase === 'loading' ? 'Loading older posts…' : 'Show older posts'}</button>
                    {#if olderPhase === 'error'}<p role="alert">No connection, so older posts can't load. Tap Show older posts to try again.</p>{/if}
                  {/if}
                  <ol class="posts">
                    {#each posts as p (p.id)}
                      <li>
                        <p class="who">{p.mine ? 'You' : p.handle}</p>
                        <p class="body">{p.body}</p>
                        {#if !p.mine}<button type="button" class="report" onclick={() => report(p.id, f.id)}>Report this post</button>{/if}
                      </li>
                    {/each}
                  </ol>
                  <form onsubmit={(e) => { e.preventDefault(); send(f); }}>
                    <label for="fs-write-{f.id}">Write to the Fireside</label>
                    <textarea id="fs-write-{f.id}" rows="3" maxlength="5000" bind:value={draft}></textarea>
                    <button type="submit" class="primary" disabled={busy || !draft.trim()}>Send</button>
                  </form>
                {/if}
              </section>
            {/if}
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
</LookPage>

<style>
  /* U2b: the look comes from the shared page shell (look.css .lk-page); here only this page's own parts */
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; }
  ul > li { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: grid; gap: 10px; }
  ul > li h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .rules { list-style: disc; padding-left: 20px; gap: 4px; }
  .rules li { padding: 0; background: none; box-shadow: none; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 600; color: var(--t-text); }
  button:not(.primary) { min-height: 48px; padding: 0 16px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.2 "DM Sans", system-ui, sans-serif; cursor: pointer; }
  .ask { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: inset 0 0 0 2px var(--t-text); }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .said { margin: 0; font-weight: 600; }
  .thread { display: grid; gap: 10px; padding-top: 10px; box-shadow: inset 0 1px 0 var(--lk-hair); }
  h3 { margin: 0; font: 700 calc(11px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.16em; text-transform: uppercase; color: var(--t-accent); }
  .posts { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .posts li { padding: 10px 12px; border-radius: var(--lk-radius-card); background: var(--t-page); box-shadow: none; }
  .who { margin: 0; font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .body { margin: 4px 0; white-space: pre-wrap; overflow-wrap: break-word; }
  form { display: grid; gap: 8px; }
</style>
