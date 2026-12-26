<!-- G115 (docs/design/fire-2026-12-25): the one card on the page is his place at the event (operator, 26 Dec). -->
<!-- Batch 14 · N12 Events and conferences: "I'm coming" (private) [P] (Gemini labelled it BM-18, a talk code in the spec).
     Built with LookPage and the kit (Toaster, toast).
     Private RSVP (zero public attendee list), neutral .ics download (Δ147), silent cancel, Brother's fund link.
     Reviewed 19 Dec: no RSVP endpoint exists. The mark lives on this page only (never in browser storage: which events a man
     attends would show on a shared phone) and the page says so; the demo check-in code and the link to the missing /events/checkin removed. 
     The .ics download was removed: the shared helper needs a real start time and these demo items have none, so a
     file could only carry an invented time. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';

  let { data } = $props();
  const ev = $derived(data.event);

  let rsvped = $state(false);

  function setRsvp(next: boolean) {
    rsvped = next;
    toast(
      next
        ? 'Demo only: shown on this page, not saved and not sent. RSVPs are not connected yet.'
        : 'Demo only: unmarked. Nothing was saved or sent.',
      { kind: 'info' }
    );
  }

</script>

<svelte:head><title>RSVP · {ev.title}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="evt-rsvp lk-open" data-screen-code="N12" data-rsvped={rsvped ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA · PRIVATE RSVP</p>
    <h1>{rsvped ? 'Marked: I’m coming (demo, not saved)' : `RSVP for ${ev.title}`}</h1>
    <p class="meta">{ev.date} · {ev.area} · {ev.cost}</p>

    <section class="panel" role="status" aria-live="polite">
      {#if rsvped}
        <p class="body"><strong>Demo only: not saved, not sent.</strong> Not connected yet: the host has not been told. When it is, other attendees never see your handle and cancelling has no penalty.</p>
        <div class="acts">
          <button type="button" class="lk-btn ghost wide" data-action="bm18.cancel" onclick={() => setRsvp(false)}>
            Cancel RSVP quietly
          </button>
        </div>
      {:else}
        <p class="body">Mark that you are coming. There is no public attendee list. Demo: the mark is not saved or sent.</p>
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="bm18.confirm" onclick={() => setRsvp(true)}>
            I’m coming (demo)
          </button>
          <a class="lk-btn ghost wide" href="/better-man/brothers-fund">Need ticket support? Ask the brother's fund</a>
        </div>
      {/if}
    </section>

    <p class="small"><a href="/events/{encodeURIComponent(ev.id)}">Back to event detail</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .evt-rsvp { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .small a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
