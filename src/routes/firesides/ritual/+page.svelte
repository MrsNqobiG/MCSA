<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N11 Weekly Fireside. F10 (22 Dec 2026): real, /api/rooms/[id]/weekly. It runs only once its moderator opens it. An answer is an ordinary
     post in the room, so everything that protects a post (report, pauses, the safety check, Help) holds here too. Text only for now. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import Hearth from '$lib/look/Hearth.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { send } from '$lib/recovered-client';
  import { refForContent } from '$lib/client-ref.js';
  import { whyNot } from '$lib/post-client';
  import { loadWeekly, roomHref } from '$lib/rooms-client';

  let id = $state(''), joined = $state(false), text = $state(''), busy = $state(false), error = $state(''), helped = $state(''), keep = $state(false);
  const refFor = refForContent(); // sent again after a lost answer: it lands once; changed words are a new answer
  let got = $state<Awaited<ReturnType<typeof loadWeekly>> | null>(null);
  const p = $derived(got?.state === 'ok' ? got.page : null), w = $derived(p?.weekly ?? null);
  async function load() { got = null; got = id ? await loadWeekly(fetch, id) : { state: 'not_found' }; }
  /** what changed takes the focus: the button he used may be gone */
  async function show() { await tick(); document.getElementById('n11-now')?.focus(); }
  /** in place: his words stay in the box, also when the hour ended while he wrote */
  async function look() {
    const was = w?.state, r = await loadWeekly(fetch, id);
    if (r.state !== 'ok') { toast(r.state === 'signed_out' ? 'You are signed out. Sign in, then come back.' : "Couldn't get what is new. Check your signal and try again.", { kind: 'error' }); return; }
    keep = text.trim() !== ''; got = r;
    if (r.page.weekly?.state !== was) await show();
  }
  onMount(() => { id = page.url.searchParams.get('room') ?? ''; void load(); });
  async function answer(e: SubmitEvent) {
    e.preventDefault();
    const body = text.trim();
    if (busy) return;
    if (!body) { error = 'Write something first.'; return; }
    busy = true; error = '';
    const r = await send(fetch, 'POST', '/api/posts', { roomId: id, body, visibility: 'room', clientRef: refFor(id, body) });
    if (r.ok) { text = ''; await look(); toast(w?.state === 'live' ? 'Sent.' : 'The hour had ended. Your words are in the Fireside.', { kind: 'done' }); }
    else error = whyNot('Your answer was not sent. It is still in the box.', r.reason);
    busy = false;
  }
  const when = (iso: string) => new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' });
</script>

<svelte:head><title>Weekly Fireside · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f10 lk-open" data-screen-code="N11" data-state={got?.state ?? 'loading'} data-weekly={w?.state}>
    {#if p}<Hearth level={w?.state === 'live' ? 1 : 0.72}/>{/if}
    <h1>Weekly Fireside</h1>
    {#if p}
      <p class="lede">{p.room.name}{w ? ` · ${w.day}s at ${w.time}` : ''}</p>
      {#if !w}<p class="panel" role="status">This Fireside has no weekly time yet. Its moderator sets one.</p>
      {:else}
        <section class="panel" aria-labelledby="n11-q"><h2 id="n11-q">Three opening questions</h2><ol class="asks">{#each w.questions as q, i (i)}<li>{q}</li>{/each}</ol></section>
        {#if w.state === 'upcoming'}<p class="panel" id="n11-now" tabindex="-1" role="status">The next one is on {new Date(w.startsAt).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Johannesburg' })} at {w.time}. It lasts an hour.</p>
        {:else if !w.held}<p class="panel" role="status">No moderator holds this Fireside now, so the weekly one can't run. It comes back when somebody holds it.</p>
        {:else if w.state === 'no_moderator'}<section class="panel"><p id="n11-now" tabindex="-1" role="status">Waiting for the moderator. It starts when he opens it.</p><button type="button" class="lk-btn wide" onclick={look}>Look again</button></section>
        {:else if w.state === 'live' && !joined}
          <p class="panel" id="n11-now" tabindex="-1" role="status">It is on now, until {when(w.endsAt!)}. The moderator is here.</p>
          <button type="button" class="lk-btn wide" data-action="n11.join" onclick={() => { joined = true; void show(); }}>Join</button>
        {:else}
          <section class="panel" aria-labelledby="n11-now"><h2 id="n11-now" tabindex="-1">{w.state === 'live' ? 'What men are saying' : 'What was said'}</h2>
            <ul class="plain" data-words>{#each p.words as m (m.id)}<li><strong>{m.mine ? 'You' : m.handle}</strong> <span class="small">{when(m.createdAt)}</span><br><span class="body">{m.body}</span>{#if !m.mine}<br><a href="/posts/{m.id}">Answer or report</a>{/if}</li>{:else}<li>Nobody has said anything yet.</li>{/each}</ul>
            {#if w.state === 'live'}<button type="button" class="go" onclick={look}>Show new words</button>{/if}
          </section>
          {#if w.state === 'live' || keep}
            <form class="panel" onsubmit={answer} novalidate>
              {#if w.state !== 'live'}<p><strong>The hour ended while you were writing.</strong> You can still send this. It goes into the Fireside.</p>{/if}
              <Field name="answer" label="Your answer" hint="Any of the three. Men who can see this Fireside can read it." multiline maxlength={2000} bind:value={text}/>
              {#if error}<p role="alert"><strong>{error}</strong></p>{/if}
              <button type="submit" class="lk-btn wide" data-action="n11.send" aria-disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
            </form>
          {/if}
          <!-- F131: outside the form, which goes when the hour ends: the offer stays -->
          <HeavyOffer {text}/>
          {#if w.state === 'ended'}
            <section class="panel" aria-labelledby="n11-h"><h2 id="n11-h">Did that help?</h2>
              <div id="n11-said" tabindex="-1" role="status">{#if helped}<p>{helped === 'Not really' ? 'Thanks for saying so. If something is still on your mind, a person can listen.' : 'Good. See you next week.'}</p>{/if}</div>
              {#if !helped}<div class="row">{#each ['Yes', 'A bit', 'Not really'] as o (o)}<button type="button" class="lk-btn sm ghost" onclick={async () => { helped = o; await tick(); document.getElementById('n11-said')?.focus(); }}>{o}</button>{/each}</div><p class="small">Only you see this. We don't keep it.</p>
              {:else if helped === 'Not really'}<a class="lk-btn wide" href="/help" data-sveltekit-reload>Help</a>{/if}
            </section>
          {/if}
        {/if}
      {/if}
      <p class="small"><a href={roomHref(id)}>Back to the Fireside</a></p>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="the weekly Fireside" retry={load} gone="This Fireside is not here, or it is for its members only."/>
      <p class="small"><a href="/?screen=rooms">All Firesides</a></p>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .f10 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .f10 h1:not(:first-child) { margin-top: 0; }
  /* L1514: the questions are what the hour is about, so they are the large words, as in a crew huddle */
  .panel .asks { padding: 0; list-style: none; counter-reset: q; gap: 0; }
  .panel .asks li { counter-increment: q; display: grid; grid-template-columns: 1.3em minmax(0, 1fr); padding: 14px 0; font: 500 min(calc(27px * var(--lk-a)), 11vw) / 1.16 var(--lk-display); font-synthesis: none; }
  .asks li + li { border-top: 1px solid var(--lk-hair); }
  .asks li::before { content: counter(q); color: var(--w-ember-text); }
  .plain .body { font-size: calc(17px * var(--lk-a)); }
  .row .lk-btn { width: auto; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  ol, ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  .plain { padding: 0; list-style: none; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { display: inline-flex; align-items: center; min-height: 48px; }
  .panel a:not(.lk-btn) { display: inline-flex; align-items: center; min-height: 48px; font-weight: 600; color: var(--t-text); }
  .body { white-space: pre-line; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
