<!-- N12 Events: crew link-ups. F446 (29 Dec 2026): real, /api/linkups. For men in a crew: what is still to come in his crews. A person
     reads each one before the crew sees it. "I'm coming" is his own mark: the man who suggested it sees how many, never who. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { page } from '$app/state';
  import { buildCalendarIcs } from '$lib/bookings-flow.js';
  import { whenSA } from '$lib/crews-client';
  import { coming, linkupWhyNot, loadLinkUps, takeOff, type LinkUp } from '$lib/linkups-client';
  import cfg from '../../../../config/linkups.v0.json';

  let got = $state<Awaited<ReturnType<typeof loadLinkUps>> | null>(null), busy = $state(''), said = $state(''), error = $state('');
  let going = $state<LinkUp | null>(null), sure = $state(false);
  async function load(quiet = false) { if (!quiet) got = null; got = await loadLinkUps(fetch); }
  onMount(() => { if (page.state.linkupSent) said = 'Sent. A moderator reads it first. We tell you when your crew can see it.'; void load(); });
  async function mark(l: LinkUp) {
    if (busy) return;
    busy = l.id; said = error = '';
    const r = await coming(fetch, l.id, !l.coming);
    if (r.ok) l.coming = r.body.coming === true; else error = linkupWhyNot('Not saved.', r.reason);
    if (!r.ok && r.reason === 'linkup_gone') await load(true);
    busy = '';
  }
  async function off() {
    const l = going;
    if (!l || busy) return;
    busy = l.id; said = error = '';
    const r = await takeOff(fetch, l.id);
    if (r.ok) said = l.waiting ? 'Taken off. Your crew never saw it.' : 'Taken off. Every man who said he was coming is told.'; else error = linkupWhyNot('Not taken off.', r.reason);
    if (r.ok || r.reason === 'linkup_gone') await load(true);
    busy = '';
  }
  function calendar(l: LinkUp) {
    const ics = buildCalendarIcs({ uid: l.id, start: l.startsAt });
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'mcsa.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
</script>

<svelte:head><title>Crew link-ups · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="linkups lk-open" data-screen-code="N12" data-state={got?.state ?? 'loading'}>
    <h1>Crew link-ups</h1>
    <p class="lede">Your crew, meeting in real life. Nobody has to come, and only you see that you're coming.</p>
    {#if said}<p role="status"><strong>{said}</strong></p>{/if}
    {#if error}<p role="alert"><strong>{error}</strong></p>{/if}
    {#if got?.state === 'ok'}
      {#if !got.crews.length}
        <p>Link-ups belong to a crew, and you are not in one yet.</p>
        <a class="lk-btn wide" href="/crews">Find a crew</a>
      {:else}
        {#each got.linkups as l (l.id)}
          <section class="one" data-linkup={l.id} aria-labelledby="l-{l.id}">
            <h2 id="l-{l.id}">{whenSA(l.startsAt)}</h2>
            <p><strong>{l.where}</strong></p>
            {#if l.note}<p class="words">{l.note}</p>{/if}
            <p class="meta">{l.crew.name}. {l.mine ? 'You suggested this.' : `${l.handle} suggested this.`}</p>
            {#if l.waiting}<p>Waiting for a moderator to read it. Only you can see it for now.</p>
            {:else if l.mine}<p data-total>{l.total === 0 ? 'Nobody has said he is coming yet.' : l.total === 1 ? 'One man says he is coming.' : `${l.total} men say they are coming.`} You see how many, never who.</p>
            {:else}<button type="button" class={l.coming ? 'lk-btn ghost wide' : 'lk-btn wide'} disabled={busy === l.id} aria-label="{l.coming ? "I'm not coming any more" : "I'm coming"}: {whenSA(l.startsAt)}" onclick={() => mark(l)}>{l.coming ? "I'm not coming any more" : "I'm coming"}</button>
              {#if l.coming}<p data-coming>You're coming. The man who suggested it sees one more man, never your name.</p>{/if}{/if}
            {#if !l.waiting}
              <button type="button" class="lk-btn ghost wide" onclick={() => calendar(l)}>Add to my calendar</button>
              <p class="links"><a href="https://www.google.com/maps/search/?api=1&query={encodeURIComponent(l.where)}" rel="noopener noreferrer">Directions (opens Google Maps)</a>
                <a href="/posts/{l.id}">{l.mine ? 'Open it with the replies' : 'Reply to it, or report it'}</a></p>
            {/if}
            {#if l.mine}<button type="button" class="lk-btn ghost wide" disabled={busy === l.id} onclick={() => { going = l; sure = true; }}>Take it off</button>{/if}
          </section>
        {:else}<p>No link-up is planned in your {got.crews.length === 1 ? 'crew' : 'crews'}. Somebody has to go first.</p>{/each}
        <a class="lk-btn wide" class:ghost={got.linkups.length > 0} href="/events/linkups/new">Suggest a link-up</a>
        <h2 class="before">Before you go</h2>
        <ul>{#each cfg.rules as r (r)}<li>{r}</li>{/each}</ul>
        <p class="meta">The calendar entry says only "MCSA appointment". The day after, we forget who said he was coming.</p>
      {/if}
    {:else}<PageState state={got?.state ?? 'loading'} what="your crew's link-ups" retry={load}/>{/if}
    <p class="small"><a href="/crews">My crew</a> · <a href="/events">Events</a></p>
  </main>
</LookPage>
<ConfirmDialog bind:open={sure} title="Take this link-up off?" description={going?.waiting ? 'Your crew has not seen it. This can’t be undone.' : 'It leaves your crew’s page, and every man who said he is coming is told. This can’t be undone.'} confirm="Take it off" cancel="Keep it" onconfirm={() => void off()}/>

<style>
  .linkups { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
  .panel h2 { margin: 0; font: 500 calc(30px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .meta, .body { overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .small a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
  .words { white-space: pre-wrap; }
  .links { display: flex; flex-direction: column; }
  .links a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
  ul { margin: 0; padding-left: 20px; display: grid; gap: 8px; line-height: 1.5; }
</style>
