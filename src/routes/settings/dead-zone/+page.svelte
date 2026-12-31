<!-- ST-17 Dead-zone forecast (F66; operator 19 Oct, and 23 Dec: "Forecast only"). The phone notes, hour by hour, whether
     MCSA answered it, and says when its signal usually drops. It does not save things ahead: a web app cannot wake itself.
     On this phone only; nothing is sent; no location. On unless he switches it off. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { DAYS_NEEDED, forecast, fresh, readLearned, writeLearned, type Learned } from '$lib/dead-zone';

  // null: this phone will not let the app read its own notes
  let learned = $state<Learned | null>(fresh()), ready = $state(false), said = $state(''), asking = $state(false);
  const now = $derived(learned ? forecast(learned) : null);
  const any = $derived(!!learned && (learned.days > 0 || (learned.today[0] | learned.today[1]) !== 0));
  const REFUSED = "This phone didn't let us save that. Nothing changed.";
  /** the newest notes on the phone (another page may have added some since this one opened), changed, then kept */
  function keep(change: (l: Learned) => Learned, done: string): boolean {
    const latest = readLearned(), next = latest && change(latest);
    if (next && writeLearned(next)) { learned = next; said = done; return true; }
    said = REFUSED; return false;
  }
  const at = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };
  async function forget() {
    keep((l) => fresh(l.on), 'Forgotten. It starts again from today.'); asking = false;
    await tick(); document.getElementById('dz-said')?.focus(); // the button may be gone: focus goes to what was said
  }
  onMount(() => { learned = readLearned(); ready = true; });
</script>

<svelte:head><title>Dead-zone forecast · Settings</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="ST-17" data-state={ready ? 'ok' : 'loading'} data-forecast={ready ? now?.state ?? 'blocked' : undefined}>
    <h1>Dead-zone forecast</h1>
    <p class="lede">Your phone learns what time of day your signal usually drops, so you can plan around it.</p>
    <p>It uses only this phone's own notes of when MCSA answered. No location. It never leaves the phone.</p>
    {#if !ready}<p>Reading this phone…</p>
    {:else if !learned || !now}<p>This phone won't let the app keep notes, so it can't learn when your signal drops.</p>
    {:else}
      <button type="button" class="sw" role="switch" aria-checked={learned.on} aria-labelledby="dz-n"
        onclick={() => keep((l) => ({ ...l, on: !l.on }), learned?.on ? 'Off. Your phone has stopped learning.' : 'On. Your phone is learning again.')}>
        <span id="dz-n">Learn when my signal drops</span><span class="state" aria-hidden="true">{learned.on ? 'On' : 'Off'}</span>
      </button>
    {/if}
    <p id="dz-said" class="said" role="status" tabindex="-1">{said}</p>

    {#if ready && learned && now}
      <h2>What it has learned</h2>
      {#if now.state === 'off'}<p>The forecast is off. Nothing is being learned.</p>
      {:else if now.state === 'learning'}<p>Not enough history yet. It has {now.days} of the {DAYS_NEEDED} days it needs. It learns only on days you open the app.</p>
      {:else if now.state === 'steady'}<p>From {now.days} days of notes, no time of day stands out.</p>
      {:else}
        <p>From {now.days} days of notes, your signal has usually dropped at about:</p>
        <ul>{#each now.spans as s (s)}<li>{s}</li>{/each}</ul>
        <p class="small">Send what matters before then. Posts and messages you write with no signal wait on your phone and go when signal is back.</p>
      {/if}
      {#if any && asking}
        {@const days = now.state === 'off' ? 0 : now.days}
        <p id="dz-q" tabindex="-1">Forget {days ? `${days} ${days === 1 ? 'day' : 'days'} of notes` : 'its notes'}? They can't be brought back.</p>
        <button type="button" class="lk-btn wide" onclick={forget}>Yes, forget them</button>
        <button type="button" class="lk-btn ghost wide" onclick={() => { asking = false; void at('dz-f'); }}>Keep them</button>
      {:else if any}<button type="button" id="dz-f" class="lk-btn ghost wide" onclick={() => { asking = true; said = ''; void at('dz-q'); }}>Forget what it learned</button>{/if}
    {/if}
    <a class="quiet" href="/?screen=settings">Back to Settings</a>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p, .said { margin: 0; }
  .said:empty { display: none; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .small { color: var(--t-muted); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, ul { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .sw { width: 100%; min-height: 64px; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); font: inherit; font-weight: 600; text-align: left; cursor: pointer; }
  .state { flex: none; min-width: 44px; padding: 6px 8px; border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); text-align: center; font-weight: 700; box-sizing: border-box; }
  .sw[aria-checked='true'] .state { background: var(--t-text); color: var(--t-surface); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
