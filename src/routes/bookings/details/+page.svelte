<!-- N28 (F155) Share my details with this professional (operator, 25 Dec: "Build it that way"). His real name and area, nothing
     else, only if he wants to. Nothing he types is kept on the phone. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ (the consent words). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import OneBooking from '$lib/components/OneBooking.svelte';
  import cfg from '../../../../config/share-details.v0.json';
  import { canCancel, isPast, type Booking } from '$lib/bookings-flow.js';

  let one = $state<ReturnType<typeof OneBooking>>();
  let said = $state(''), now = $state(0), name = $state(''), area = $state(''), busy = $state(false);
  let bad = $state<'name' | 'area' | null>(null);
  let shared = $state<{ id: string; expertHandle: string }[] | null>(null);
  let sentNow = $state(false);
  type Part = 'both' | 'name' | 'area';
  let part = $state<Part>('both'); // F445: "Allow less" on /privacy/details opens this with one picked
  onMount(() => { if (new URLSearchParams(location.search).has('less')) part = 'name'; });
  const PARTS: [Part, string][] = [['both', 'My name and my area'], ['name', 'Only my name'], ['area', 'Only my area']];
  const has = (b: Booking) => !!shared?.some((s) => s.expertHandle === b.expertHandle);

  async function look() {
    try {
      const r = await fetch('/api/share-details', { signal: AbortSignal.timeout(12_000) });
      shared = r.ok ? (await r.json()).shared : null;
    } catch { shared = null; }
  }
  onMount(look);

  const WHY: Record<string, string> = {
    no_booking: 'Not shared: this booking is no longer open.',
    signed_out: 'Not shared: you are signed out. Sign in, then share it again.',
    rate_limited: 'Not shared: too many tries in the last hour. Try again later.',
    too_long: `Not shared: each box holds up to ${cfg.maxLetters} letters.`
  };
  async function send(e: SubmitEvent, b: Booking) {
    e.preventDefault();
    if (busy) return;
    bad = part !== 'area' && !name.trim() ? 'name' : part !== 'name' && !area.trim() ? 'area' : null;
    if (bad) { document.getElementById(`d-${bad}`)?.focus(); return; }
    busy = true;
    try {
      const r = await fetch('/api/share-details', {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(12_000),
        body: JSON.stringify({ bookingId: b.id, name: part === 'area' ? '' : name, area: part === 'name' ? '' : area, ...(part === 'both' ? {} : { only: part }), consented: true })
      });
      const d = await r.json();
      if (d.ok === true) {
        name = area = ''; sentNow = true;
        await look();
        await one?.say(`Shared with ${b.expertHandle}.`); one?.top();
      } else await one?.say(WHY[d.reason] ?? 'Not shared. Check both boxes and try again.');
    } catch {
      await one?.say("MCSA didn't answer, so we can't say if it was shared. Your words are still here. Share it again when you have signal: it counts once.");
    } finally { busy = false; }
  }
</script>

<OneBooking bind:this={one} code="N28" title="Share your name and area" lead="Only if you want to. Your booking stays the same either way." bind:said bind:now>
  {#snippet children(b)}
    {#if !canCancel(b) || isPast(b, now)}
      <p>This booking is over, so there is nothing to share.</p>
    {:else if sentNow || has(b)}
      <section class="box" data-shared>
        <h2>You share what you typed with {b.expertHandle}</h2>
        <p>{b.status === 'confirmed' ? 'They can open it now.' : b.offered ? 'They can open it once you say yes to the time.' : 'They can open it once they confirm the booking.'} Each time they do, it is written down where you can see it.</p>
      </section>
      <a class="primary" href="/bookings/confirmation?id={encodeURIComponent(b.id)}">Done</a>
      <a class="ghost" href="/privacy/details">See or stop what you share</a>
    {:else}
      <form class="box" onsubmit={(e) => send(e, b)} novalidate>
        <fieldset><legend>What to share</legend>{#each PARTS as [v, words] (v)}<label class="pick"><input type="radio" name="part" value={v} bind:group={part} onchange={() => (bad = null)} /> {words}</label>{/each}</fieldset>
        {#if part !== 'area'}
        <label for="d-name">Your real name</label>
        <input id="d-name" bind:value={name} maxlength={cfg.maxLetters} autocomplete="off" autocapitalize="words" spellcheck="false" aria-invalid={bad === 'name'} aria-describedby={bad === 'name' ? 'd-name-e' : undefined} />
        {#if bad === 'name'}<p id="d-name-e" class="err">Type your name, or skip.</p>{/if}
        {/if}{#if part !== 'name'}
        <label for="d-area">Your area</label>
        <input id="d-area" bind:value={area} maxlength={cfg.maxLetters} autocomplete="off" autocapitalize="words" spellcheck="false" aria-invalid={bad === 'area'} aria-describedby={bad === 'area' ? 'd-area-e d-area-h' : 'd-area-h'} />
        <p id="d-area-h" class="small">Your suburb or town is enough. Not your street.</p>
        {#if bad === 'area'}<p id="d-area-e" class="err">Type your area, or skip.</p>{/if}
        {/if}
        <p data-consent>{cfg.consent.wording}</p>
        <div class="two">
          <button class="primary" aria-disabled={busy}>{busy ? 'Sharing…' : cfg.consent.yes}</button>
          <a class="primary" href="/bookings/confirmation?id={encodeURIComponent(b.id)}">Skip</a>
        </div>
      </form>
    {/if}
  {/snippet}
</OneBooking>

<style>
  .box { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .box h2, .box p { margin: 0; overflow-wrap: anywhere; }
  .box h2 { font-size: 1.15rem; }
  label { font-weight: 700; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 400; }
  .pick input { width: 24px; height: 24px; margin: 0; flex: none; accent-color: var(--t-text); }
  input:not([type='radio']) { min-height: 48px; width: 100%; box-sizing: border-box; padding: 10px 12px; font: inherit; color: var(--t-text); background: var(--t-bg); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn, 3px); }
  .err { font-weight: 700; }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
  .two > * { width: 100%; box-sizing: border-box; text-align: center; }
</style>
