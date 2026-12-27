<!-- HP-30 Share how it went (22 Dec 2026). Only from a tap of his own: nothing on MCSA asks for it, and it is never offered after
     Help or a heavy check-in. One place at a time, and before he shares the page says who will see it and that it shows he got
     help. The professional is never named here: his words are checked for the names of the ones he booked. Naming one to a brother
     waits for the lawyer. With no signal a message, and since F109 a share to a Fireside or the wall, waits on this phone and goes by itself;
     since F110 a share to his crew does too. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { loadRoomSwitches, read, send } from '$lib/recovered-client';
  import { loadInbox, why } from '$lib/talk-client';
  import { loadMine, crewWhyNot } from '$lib/crews-client';
  import { whyNot } from '$lib/post-client';
  import { act, mark, onlyFor } from '$lib/message-store';
  import { share as keepAndPost } from '$lib/post-store';
  import { namesAPro, SHARE } from '$lib/bookings-flow.js';
  import { toolById } from '$lib/better-man-tools.js';
  import { newClientRef } from '$lib/client-ref.js';
  import { cardLink } from '$lib/share-card.js';

  type Kind = 'brother' | 'crew' | 'fireside' | 'wall';
  type Place = { id: string; name: string };
  const tool = $derived(toolById(page.url.searchParams.get('tool') ?? ''));
  const MAX = 1000;
  // F108: the card under his words: the tool he used, or Help. A fixed mark, never an address.
  const card = $derived(tool ? `tool:${tool.id}` : 'help');
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let me = $state(''), pros = $state<string[]>([]), places = $state<Record<Kind, Place[]>>({ brother: [], crew: [], fireside: [], wall: [] });
  let words = $state(''), kind = $state<Kind | ''>(''), to = $state(''), busy = $state(false), said = $state('');
  let done = $state<{ href: string; line: string } | null>(null);
  const kinds = $derived((['brother', 'crew', 'fireside', 'wall'] as const).filter((k) => places[k].length));
  const place = $derived(kind ? places[kind].find((p) => p.id === to) : undefined);
  // one reference for each place and words, kept while the page is open: going back to a place after a lost answer never posts twice
  const refs = new Map<string, string | undefined>();
  const ref = (...what: string[]) => { const key = JSON.stringify(what); if (!refs.has(key)) refs.set(key, newClientRef()); return refs.get(key); };

  async function say(line: string) { said = ''; await tick(); said = line; }
  async function load() {
    view = 'loading';
    const at = mark(), [inbox, crews, rooms, booked] = await Promise.all([loadInbox(fetch), loadMine(fetch), loadRoomSwitches(fetch), read(fetch, '/api/bookings?pros=1')]);
    const all = [inbox, crews, rooms, booked];
    if (all.some((r) => r.state === 'signed_out')) { view = 'signed_out'; return; }
    // his bookings are needed too: without them a professional's name could slip through
    if (inbox.state !== 'ok' || crews.state !== 'ok' || rooms.state !== 'ok' || booked.state !== 'ok' || !Array.isArray(booked.body.pros)) { view = 'error'; return; }
    me = inbox.me; await onlyFor(me, at).catch(() => {});
    pros = booked.body.pros as string[];
    const firesides = rooms.rooms.map((r) => ({ id: r.id, name: r.name }));
    places = {
      brother: inbox.threads.filter((t) => !t.expert).map((t) => ({ id: t.id, name: t.handle })),
      crew: crews.crews.map((c) => ({ id: c.id, name: c.name })),
      fireside: firesides,
      wall: rooms.rooms.filter((r) => !r.neverOnProfile).map((r) => ({ id: r.id, name: r.name }))
    };
    view = 'ok';
  }
  onMount(() => { words = tool ? SHARE.toolLine.replace('{tool}', tool.name) : SHARE.sessionLine; void load(); });
  function pick(k: Kind) { kind = k; to = places[k].length === 1 ? places[k][0].id : ''; said = ''; }

  async function share(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    const body = words.trim(), k = kind, p = place;
    if (!body) return say('Write a line first.');
    if (!k || !p) return say('Pick where it goes.');
    if (namesAPro(body, pros)) return say(SHARE.named);
    busy = true; said = '';
    let line = '', href = '', unsure = false;
    if (k === 'brother') {
      const r = await act(fetch, { kind: 'send', who: me, thread: p.id, handle: p.name, at: Date.now(), ref: ref(k, p.id, body) ?? '', body, card });
      href = `/messages/${encodeURIComponent(p.id)}`;
      if (r.state === 'done') done = { href, line: `Sent to ${p.name}.` };
      else if (r.state === 'waits') done = { href, line: `Not sent yet. It is kept on this phone and goes when you open your messages with signal.` };
      else { unsure = r.state === 'unkept'; line = unsure ? why(r.reason === 'gone' ? 'gone' : 'offline') : `Not sent. ${why(r.reason)}`; }
    } else {
      // F109, F110: a Fireside, the wall or his crew. Kept on this phone first, then sent, like a post from Home: with no signal it
      // waits and goes by itself, once. A crew's talk is a post in its own room, so it goes by the same road.
      const crew = k === 'crew', no = (reason: string) => crew ? crewWhyNot('Not shared.', reason) : whyNot('Not shared.', reason);
      const post = { roomId: p.id, body, visibility: k === 'wall' ? 'public' : 'room', clientRef: ref(k, p.id, body) ?? '', card };
      const seen = (id: string) => crew ? `/crews/${encodeURIComponent(p.id)}` : `/posts/${encodeURIComponent(id)}`;
      const r = await keepAndPost(fetch, post, me, p.name, () => false, false);
      if (r.state === 'done') done = { href: seen(r.id), line: 'Shared.' };
      else if (r.state === 'waits' || r.state === 'held') done = { href: '/?screen=home', line: 'Not shared yet. It is kept on this phone and goes when you open MCSA with signal.' };
      else if (r.state === 'refused') line = !crew && r.message ? r.message : no(r.reason === 'bad_room' && crew ? 'not_found' : r.reason);
      else { // this phone could not keep it: sent straight, as before
        const s = await send(fetch, 'POST', '/api/posts', post);
        if (s.ok) done = { href: seen(String(s.body.postId)), line: 'Shared.' };
        else { unsure = s.reason === 'offline'; line = unsure ? why('offline') : no(s.reason); }
      }
    }
    busy = false; await tick();
    if (done) document.getElementById('share-done')?.focus();
    else await say(`${line} Your words are still here.${unsure ? ` They may already be with ${p.name}. Sharing the same words there again is safe: they arrive once.` : ''}`);
  }
</script>

<svelte:head><title>Share how it went · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-30" data-state={done ? 'done' : view}>
    <h1>Share how it went</h1>
    <p class="said" role="status">{said}</p>
    {#if done}
      <h2 id="share-done" tabindex="-1">{done.line}</h2>
      <HeavyOffer text={words} verb={null}/>
      <a class="lk-btn" href={done.href}>{done.href === '/?screen=home' ? 'Go to Home' : 'See it'}</a>
      <a class="lk-btn ghost" href="/bookings">See my bookings</a>
    {:else if view === 'ok' && !kinds.length}
      <EmptyState icon="users" text="Nowhere to share it yet. Join a Fireside or a crew, or talk to a brother first." />
      <a class="lk-btn" href="/?screen=rooms">See the Firesides</a>
    {:else if view === 'ok'}
      <p class="lede">Only if you want to. It can help the next man.</p>
      <form onsubmit={share}>
        <label for="share-words">Your words</label>
        <textarea id="share-words" rows="4" maxlength={MAX} bind:value={words} aria-describedby="share-name"></textarea>
        <p id="share-name" class="small">Leave the professional's name out.</p>
        <p class="small" data-card-line>Under your words goes one link: {cardLink(card)?.help ? 'to Help' : `to the tool, ${tool?.name}`}.</p>
        <HeavyOffer text={words} verb="share"/>
        <fieldset>
          <legend>Where does it go?</legend>
          {#each kinds as k (k)}<label class="pick"><input type="radio" name="kind" value={k} checked={kind === k} onchange={() => pick(k)} />{SHARE.kinds[k].label}</label>{/each}
        </fieldset>
        {#if kind}
          <label for="share-to">{SHARE.kinds[kind].which}</label>
          <select id="share-to" bind:value={to}>
            <option value="" disabled>Pick one</option>
            {#each places[kind] as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
          </select>
          <p class="who" id="share-who"><b>Who sees it:</b> {place ? SHARE.kinds[kind].who.replace('{name}', place.name) : 'pick one first.'} {SHARE.shows}</p>
        {/if}
        <button type="submit" class="lk-btn" aria-disabled={busy} aria-describedby={kind ? 'share-who' : undefined}>{busy ? 'Sharing…' : 'Share'}</button>
        <a class="lk-btn ghost" href={tool ? '/better-man/tools' : '/bookings'}>Cancel</a>
      </form>
    {:else}<PageState state={view} what="your places to share" retry={load} />{/if}
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: 14px; max-width: 640px; margin: 0 auto; padding: 28px 22px 48px; }
  h1, h2, p { margin: 0; }
  h2 { font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  h2:focus { outline: none; }
  form { display: flex; flex-direction: column; gap: 14px; }
  fieldset { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; border: 0; min-width: 0; }
  label, legend { padding: 0; font-size: calc(16px * var(--lk-a)); font-weight: 600; color: var(--t-ink); }
  legend { margin-bottom: 8px; }
  .pick { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border-radius: var(--lk-radius-card); background: var(--t-surface); font-weight: 400; cursor: pointer; }
  .pick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
  textarea, select { box-sizing: border-box; width: 100%; min-height: 48px; padding: 12px 14px; border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-ink); font: inherit; font-size: calc(16px * var(--lk-a)); }
  .who { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-wash); color: var(--t-ink); }
  .small { font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .said { font-weight: 600; color: var(--t-ink); }
  .said:empty { position: absolute; }
</style>
