<!-- F40 (MJ-02, MJ-22): under the check-in card on Majita, once he has checked in today. Open right after his tap, closed for the
     rest of the day; after the heaviest faces it is closed too, because the help card came first. Never a pep talk, a streak or
     Man Power. Nothing is sent from here: a starter line waits in the box, and he sends it or not. ⟦COPY-UNREVIEWED⟧ -->
<script module lang="ts">
  let shown = ''; // the day it opened by itself: once. After "Not now", coming back to Majita leaves it closed
  const today = () => new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 10); // South Africa is UTC+2 all year
</script>

<script lang="ts">
  import { loadMine } from '$lib/crews-client';
  import { read } from '$lib/recovered-client';
  let { fresh, pros, rooms, write, newDay }: { fresh: boolean; pros: () => void; rooms: () => void; write: () => void; newDay: () => void } = $props();
  let open = $state(false), men = $state<number | null>(null), crews = $state<{ id: string; name: string }[]>([]), late = $state<{ id: string; name: string }[]>([]), ready = $state(false), asked = false;
  $effect(() => {
    if (!open || asked) return;
    asked = true; // only when he looks: no data spent for a closed row
    // F221: the links wait up to a second for his crews, then show without them. Crews that come later go below everything he can tap
    setTimeout(() => { ready = true; }, 1000);
    void loadMine(fetch).then((r) => { if (r.state !== 'ok') asked = false; else if (ready) late = r.crews; else crews = r.crews; ready = true; });
  });
  async function count() {
    // his own check-in may still be on its way: asked again twice, never a number before it has landed
    for (const wait of [600, 2000, 5000]) {
      await new Promise((ok) => setTimeout(ok, wait));
      const r = await read(fetch, '/api/checkin/today');
      if (r.state === 'signed_out') return;
      if (r.state === 'ok' && r.body.mine === true) { men = typeof r.body.men === 'number' ? r.body.men : null; return; }
    }
  }
  $effect(() => { if (!fresh || shown === today()) return; shown = today(); open = true; void count(); });
  // left open overnight: yesterday's check-in is not today's
  const born = today();
  const back = () => { if (document.visibilityState === 'visible' && today() !== born) newDay(); };
</script>

<svelte:document onvisibilitychange={back} />

<details class="lk-card after" data-screen-code="MJ-22" bind:open>
  <summary>Want to talk about it?</summary>
  {#if ready}
  <ul>
    <li><a href="/journal?start=1">Write it in my journal</a></li>
    {#each crews as c (c.id)}<li><a href="/crews/{c.id}?start=1">My crew: {c.name}</a></li>{/each}
    <li><button onclick={pros}>Talk to a professional</button></li>
  </ul>
  <details>
    <summary>More</summary>
    <ul>
      <li><button onclick={rooms}>Go to a Fireside</button></li>
      <li><button onclick={write}>Say it to the majita</button></li>
    </ul>
  </details>
  <button class="lk-btn ghost" onclick={(e) => { open = false; e.currentTarget.closest('details')?.querySelector('summary')?.focus(); }}>Not now</button>
  {/if}
  {#if late.length}<ul>{#each late as c (c.id)}<li><a href="/crews/{c.id}?start=1">My crew: {c.name}</a></li>{/each}</ul>{/if}
  <!-- F221: last, because it comes later than the rest: above the links it moved them under his finger -->
  <p class="lk-meta" role="status">{men ? `You're one of ${men} majita who checked in today.` : ''}</p>
</details>

<style>
  .after { padding: 4px 0; border-radius: 0; background: none; box-shadow: none; }
  .after > summary { font: 500 min(calc(24px * var(--lk-a)), 12vw) / 1.15 var(--lk-display); }
  details details { padding: 0; }
  .after[open] { padding-bottom: 16px; }
  summary { min-height: 48px; display: flex; align-items: center; gap: 8px; font-weight: 700; cursor: pointer; }
  summary::after { content: '+'; margin-left: auto; font-size: calc(20px * var(--lk-a)); }
  details[open] > summary::after { content: '–'; }
  ul { list-style: none; margin: 0; padding: 0; }
  .after > .lk-btn { margin-top: 12px; }
  li { border-bottom: 1px solid var(--lk-hair); }
  li a, li button { width: 100%; min-height: 48px; display: flex; align-items: center; padding: 0; border: 0; background: none; color: var(--t-text); font: inherit; text-align: left; text-decoration: underline; cursor: pointer; overflow-wrap: anywhere; }
</style>
