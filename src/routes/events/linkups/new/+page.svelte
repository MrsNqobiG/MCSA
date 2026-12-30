<!-- N12 Events: suggest a crew link-up. F446 (29 Dec 2026): real, POST /api/linkups. A public place and at least a day's notice; a moderator
     reads it before the crew can. What he typed stays in the boxes when it isn't sent, and nothing is kept on the phone. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { refForContent } from '$lib/client-ref.js';
  import { linkupWhyNot, loadLinkUps, suggest } from '$lib/linkups-client';
  import cfg from '../../../../../config/linkups.v0.json';

  let got = $state<Awaited<ReturnType<typeof loadLinkUps>> | null>(null);
  let crew = $state(''), day = $state(''), time = $state(''), where = $state(''), note = $state(''), open = $state(false), busy = $state(false), error = $state('');
  const refFor = refForContent();
  async function load() {
    got = null; got = await loadLinkUps(fetch);
    if (got.state === 'ok') { const asked = page.url.searchParams.get('crew'); crew = (got.crews.find((c) => c.id === asked) ?? got.crews[0])?.id ?? ''; }
  }
  onMount(() => { void load(); });
  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    error = '';
    if (!day || !time) { error = 'Pick a day and a time.'; return; }
    if (where.trim().length < 4) { error = 'Say where you want to meet.'; return; }
    if (!open) { error = 'Tick that it is a public place. We only take link-ups where other people are around.'; return; }
    busy = true;
    const b = { crew, at: `${day}T${time.slice(0, 5)}`, where: where.trim(), note: note.trim() };
    const r = await suggest(fetch, { ...b, publicPlace: true, clientRef: refFor(JSON.stringify(b)) });
    busy = false;
    if (!r.ok) { error = `${linkupWhyNot('Not sent.', r.reason)} What you typed is still here.`; return; }
    carryHelp(`${b.where} ${b.note}`);
    await goto('/events/linkups', { state: { linkupSent: true } });
  }
</script>

<svelte:head><title>Suggest a link-up · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="new-lu" data-screen-code="N12" data-state={got?.state ?? 'loading'}>
    <h1>Suggest a link-up</h1>
    {#if got?.state === 'ok' && !got.crews.length}
      <p>Link-ups belong to a crew, and you are not in one yet.</p>
      <a class="lk-btn wide" href="/crews">Find a crew</a>
    {:else if got?.state === 'ok'}
      <p class="lede">A moderator reads it first, to check that it is a safe place to meet. Then your crew can see it. We tell you when that happens.</p>
      <ul>{#each cfg.rules as r (r)}<li>{r}</li>{/each}</ul>
      <form class="lk-form" onsubmit={send} novalidate>
        {#if got.crews.length > 1}
          <label for="lu-crew">Which crew?</label>
          <select id="lu-crew" bind:value={crew}>{#each got.crews as c (c.id)}<option value={c.id}>{c.name}</option>{/each}</select>
        {/if}
        <label for="lu-day">Day</label>
        <input id="lu-day" type="date" bind:value={day} required/>
        <label for="lu-time">Time</label>
        <input id="lu-time" type="time" bind:value={time} required/>
        <label for="lu-where">Where?</label>
        <input id="lu-where" type="text" maxlength="120" autocomplete="off" aria-describedby="lu-where-h" bind:value={where} required/>
        <p class="hint" id="lu-where-h">A place anybody can walk into, and the town. Never a home address.</p>
        <label for="lu-note">Anything they should know? (optional)</label>
        <textarea id="lu-note" rows="3" maxlength="240" aria-describedby="lu-note-h" bind:value={note}></textarea>
        <p class="hint" id="lu-note-h">Leave out phone numbers and real names.</p>
        <label class="tick"><input type="checkbox" bind:checked={open}/><span>It is a public place, not somebody's home.</span></label>
        <HeavyOffer text={`${where} ${note}`} verb={null}/>
        {#if error}<p role="alert"><strong>{error}</strong></p>{/if}
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Sending…' : 'Send it to a moderator'}</button>
        <p class="hint">You can't change it after you send it. You can take it off and suggest another.</p>
      </form>
    {:else}<PageState state={got?.state ?? 'loading'} what="your crews" retry={load}/>{/if}
    <p class="small"><a href="/events/linkups">Back to link-ups</a></p>
  </main>
</LookPage>

<style>
  .new-lu, form { display: flex; flex-direction: column; gap: var(--rel-md); }
  form { gap: 10px; }
  p { margin: 0; line-height: 1.5; }
  label { font-weight: 700; margin-top: 6px; }
  input:not([type='checkbox']), select, textarea { width: 100%; box-sizing: border-box; min-height: 48px; padding: 10px 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); }
  .hint { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .tick { display: flex; gap: 12px; align-items: center; min-height: 48px; font-weight: 500; line-height: 1.4; }
  .tick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-text); }
  ul { margin: 0; padding-left: 20px; display: grid; gap: 8px; line-height: 1.5; }
</style>
