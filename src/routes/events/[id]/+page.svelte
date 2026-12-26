<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- Batch 14 · N12 Events and conferences: event detail [P] (Gemini labelled it BM-17, a talk code in the spec).
     Built with LookPage. RSVP link ("I'm coming", private).
     Reviewed 19 Dec: links to the missing check-in route and the removed feedback screen (BM-20 is REMOVED in the spec) dropped.
     The .ics download was removed: the shared helper needs a real start time and these demo items have none, so a
     file could only carry an invented time. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  let { data } = $props();
  const ev = $derived(data.event);

</script>

<svelte:head><title>{ev.title} · Events</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="evt-det lk-open" data-screen-code="N12">
    <p class="lk-label demo-chip" role="note">DEMO DATA · {ev.kind}</p>
    <h1>{ev.title}</h1>
    <p class="lede">{ev.summary}</p>

    <section class="panel">
      <dl class="facts">
        <dt>When</dt>
        <dd>{ev.date}</dd>

        <dt>Area</dt>
        <dd>{ev.area} · {ev.province}</dd>

        <dt>Cost</dt>
        <dd>{ev.cost}</dd>

        <dt>Venue &amp; privacy</dt>
        <dd>{ev.venueNote}</dd>
      </dl>

      <p class="meta">
        No public attendee list: other brothers never see who said they are coming. You can't check in at an event here yet.
      </p>

      <div class="acts">
        <a class="lk-btn wide" href="/events/{encodeURIComponent(ev.id)}/rsvp">RSVP (private)</a>
      </div>
    </section>

    <p class="small"><a href="/events">Back to Events &amp; indabas</a></p>
  </main>
</LookPage>

<style>
  .evt-det { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .facts { margin: 0; display: grid; gap: 4px; font-size: calc(15px * var(--lk-a)); }
  .facts dt { font-weight: 700; font-size: calc(12.5px * var(--lk-a)); text-transform: uppercase; letter-spacing: 0.08em; color: var(--t-muted); }
  .facts dd { margin: 0 0 8px; line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .small a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
