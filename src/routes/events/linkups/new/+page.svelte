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
  <main class="new-lu lk-open" data-screen-code="N12" data-state={got?.state ?? 'loading'}>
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
    <p class="small"><a class="back" href="/events/linkups">Back to link-ups</a></p>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .new-lu { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .lab { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  input:not([type='checkbox']) { min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 500 calc(15px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); }
  .tick { display: flex; gap: 10px; align-items: flex-start; min-height: 48px; font-size: calc(14px * var(--lk-a)); line-height: 1.45; cursor: pointer; }
  .tick input { width: 22px; height: 22px; flex: none; margin-top: 2px; accent-color: var(--t-text); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .heavy-offer .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  form { gap: 10px; }
  label { font-weight: 700; margin-top: 6px; }
  input:not([type='checkbox']), select, textarea { width: 100%; box-sizing: border-box; min-height: 48px; padding: 10px 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); }
  .hint { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  ul { margin: 0; padding-left: 20px; display: grid; gap: 8px; line-height: 1.5; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
