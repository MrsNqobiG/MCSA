<script lang="ts">
  import { fileReport } from '$lib/report-client';
  import LookPage from '$lib/look/LookPage.svelte';
  // L407 — private Firesides: discover, join only after his explicit yes, leave. The tab title never names a Fireside.
  // No member counts. L415: members read and write the conversation here.
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import cfg from '../../../config/firesides.v0.json';
  import { newClientRef } from '$lib/client-ref.js';
  import { mayHaveArrived } from '$lib/server-answer.js';

  type F = { id: string; name: string; desc: string; rules: string[]; welcome: string };
  let list = $state<F[]>([]);
  let mine = $state<string[]>([]);
  let phase = $state<'loading' | 'ready' | 'signed_out' | 'error'>('loading');
  let asking = $state<F | null>(null);
  let said = $state('');
  let busy = $state(false);

  /** We could not be reached. A time limit, or an answer we could not use, is not "no connection". */
  const noSignal = (e: unknown) => e instanceof TypeError;
  let cut = $state(false);

  async function load() {
    const online = navigator.onLine !== false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch('/api/firesides', { signal: ctrl.signal });
      clearTimeout(t);
      const j = await r.json();
      if (j.reason === 'signed_out') { phase = 'signed_out'; return; } // an ordinary answer, not a refusal (L769)
      if (!j.ok) throw new Error(String(r.status));
      list = j.firesides; mine = j.mine; phase = 'ready';
    } catch (e) { cut = noSignal(e) && !online; phase = 'error'; }
  }
  onMount(load);

  async function post(path: string, body: unknown) {
    busy = true;
    const online = navigator.onLine !== false; // read before: a line that drops after it has left also says 'offline'
    const limit = AbortSignal.timeout(12_000);
    let status: number | undefined, json: { ok?: unknown; reason?: string } | null = null;
    try {
      const r = await fetch(path, { method: 'POST', signal: limit, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      status = r.status;
      json = await r.json().catch(() => null);
    } catch { /* no answer at all */ } finally { busy = false; }
    if (typeof json?.ok === 'boolean' && (json.ok || status !== 500)) return { ok: json.ok, reason: json.reason }; // MCSA itself said so, one way or the other
    const maybe = mayHaveArrived({ aborted: limit.aborted, online, status, json });
    return { ok: false, reason: maybe ? 'late' : status === undefined ? 'offline' : undefined }; // a proxy's page may hide a yes
  }
  const LATE = "We can't tell if that went through."; // ⟦COPY-UNREVIEWED⟧
  async function join(f: F) {
    const r = await post('/api/firesides/join', { roomId: f.id, consented: true });
    asking = null;
    said = r.ok ? 'You joined. No member outside it can see that you are here.' : r.reason === 'offline' ? 'No connection. Nothing was sent; try again when you have signal.' : r.reason === 'late' ? LATE : 'That did not work. Nothing was saved.';
    await load();
    if (said === LATE) said = LATE + (phase === 'ready' ? ' The list below is what we hold.' : ' Try again to see if you are in it.');
  }
  // L415: the conversation, for members only (the server refuses anyone else). Sent means the server said so; nothing
  // is kept on the phone yet, so with no signal it says "not sent" and the words stay in the box.
  type P = { id: string; body: string; handle: string; mine: boolean };
  let open = $state('');
  let posts = $state<P[]>([]);
  let threadPhase = $state<'loading' | 'ready' | 'error'>('loading');
  let draft = $state('');
  let ref = { of: '', id: '' as string | undefined }; // the same words sent again are the same post, so a lost answer never makes two
  async function openThread(f: F) {
    open = f.id; threadPhase = 'loading';
    const online = navigator.onLine !== false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch(`/api/rooms/${encodeURIComponent(f.id)}/posts`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(String(r.status));
      posts = (await r.json()).posts; threadPhase = 'ready';
    } catch (e) { cut = noSignal(e) && !online; threadPhase = 'error'; }
  }
  async function send(f: F) {
    const body = draft.trim();
    if (!body) return;
    if (ref.of !== f.id + body) ref = { of: f.id + body, id: newClientRef() };
    const r = await post('/api/posts', { roomId: f.id, body, clientRef: ref.id });
    if (r.ok) { draft = ''; ref = { of: '', id: '' }; said = 'Sent to the Fireside.'; await openThread(f); }
    else said = r.reason === 'offline' ? 'Not sent: no connection. Your words are still in the box.' : r.reason === 'late' ? "We can't tell if it was sent. Your words are still in the box." + (ref.id ? ' If you send them again, they are posted once.' : '') : 'Not sent. Your words are still in the box.';
  }
  async function report(postId: string, roomId: string) {
    said = (await fileReport(fetch, 'post', postId, roomId, null)).line; // F30: with no signal it waits on this phone
  }
  async function leave(f: F) {
    const r = await post('/api/firesides/leave', { roomId: f.id });
    said = r.ok ? 'You left. Your membership is deleted.' : r.reason === 'late' ? LATE : 'That did not work. You are still in it.';
    await load();
    if (said === LATE) said = LATE + (phase === 'ready' ? ' The list below is what we hold.' : ' Try again to see if you are in it.');
  }
</script>

<svelte:head><title>Firesides · Men's Conference SA</title><meta name="description" content="Private Firesides: small rooms where men who share something can talk freely. Being in one never shows on your profile." /></svelte:head>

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
    <p role="alert">{cut ? "No connection, so the Firesides can't load." : "The Firesides can't load just now. It may be our side."} <button type="button" onclick={load}>Try again</button></p>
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
                {:else if threadPhase === 'error'}<p role="alert">{cut ? "No connection, so the conversation can't load." : "The conversation can't load just now. It may be our side."} <button type="button" onclick={() => openThread(f)}>Try again</button></p>
                {:else}
                  {#if posts.length === 0}<p class="empty">{f.welcome} Be the first to say howzit.</p>{/if}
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
                <HeavyOffer text={draft} verb="send" />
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
