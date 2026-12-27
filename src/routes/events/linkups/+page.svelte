<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- Batch 14 · N12 Events and conferences: crew link-ups [P] (Gemini labelled it BM-21, REMOVED in the spec).
     Built with LookPage and the kit (Toaster, toast).
     Public venues only, zero alcohol pressure, zero attendee counts/public lists, optional RSVP.
     Reviewed 19 Dec: going/not-going is demo only and the toast says nothing was sent. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { BETTER_MAN_MORE } from '$lib/better-man-more.js';

  const linkups = BETTER_MAN_MORE.linkups;
  let joinedIds: string[] = $state([]);

  function toggleJoin(id: string, crewName: string) {
    const joined = joinedIds.includes(id);
    joinedIds = joined ? joinedIds.filter((x) => x !== id) : [...joinedIds, id];
    toast(
      joined ? 'Demo only: unmarked. Nothing was sent.' : `Demo only: marked going to the ${crewName} link-up. Nothing was sent.`,
      { kind: 'info' }
    );
  }
</script>

<svelte:head><title>Crew link-ups · Events</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="linkups lk-open" data-screen-code="N12" data-public-venue-only="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA · PUBLIC VENUES ONLY</p>
    <h1>Crew link-ups</h1>
    <p class="lede">
      Informal daytime or coffee meetups for crew brothers. Always in a public venue, always optional, and never showing attendee counts.
    </p>

    <a class="lk-btn wide" href="/events/linkups/new">Propose a crew link-up</a>

    <ul class="list" aria-label="Upcoming crew link-ups">
      {#each linkups as lu (lu.id)}
        {@const going = joinedIds.includes(lu.id)}
        <li class="panel">
          <p class="meta">{lu.crewName} · {lu.province} · Hosted by @{lu.hostHandle}</p>
          <h2>{lu.when}</h2>
          <p class="body"><strong>Public venue:</strong> {lu.venue}</p>
          <p class="meta">{lu.rule}</p>
          <button
            type="button"
            class="lk-btn sm"
            data-action="bm21.rsvp"
            aria-pressed={going}
            onclick={() => toggleJoin(lu.id, lu.crewName)}
          >
            {going ? 'Going (tap to cancel)' : 'Count me in'}
          </button>
        </li>
      {/each}
    </ul>

    <p class="small"><a href="/events">Back to Events &amp; indabas</a></p>
  </main>
</LookPage>
<Toaster/>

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
</style>
