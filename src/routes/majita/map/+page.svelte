<!-- A13 Majita map, real since F105 (24 Dec 2026): the count the server keeps (GET /api/map, main PR 63).
     Province level only, no pins. Only men who said yes are counted, once a day. The numbers arrive already hidden under
     10 and rounded to 5: this page shows them as they come and never works on them again.
     He sees today's numbers after he has checked in, or after "Not today" (operator, 19 Oct): the crowd never nudges his answer.
     No moods: whether other men may see moods is still open with the operator (CLAUDE.md Appendix 3), so there is no mood here.
     His own yes or no is on this page too. The words of the yes come from the server, because those are the words put on record. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { read, send } from '$lib/recovered-client';
  import { MAJITA_CONFIG } from '$lib/majita.js';

  const copy = MAJITA_CONFIG.a13;
  type Row = { province: string; count: number | null };
  type Map = { on: boolean; province: string | null; checkedInToday: boolean; counted: boolean; national: number | null; provinces: Row[]; words: string; yes: string };
  let view = $state<'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'>('loading');
  let map = $state<Map | null>(null);
  let notToday = $state(false);
  let pick = $state(''); // the province in the box; '' = none given
  let busy = $state(false);
  let said = $state(''); // the one live line
  let failed = $state('');
  let mounted = $state(false);

  const shape = (b: Record<string, unknown>): Map | null => {
    const rows = Array.isArray(b.provinces) ? (b.provinces as Row[]).filter((r) => typeof r?.province === 'string' && (r.count === null || typeof r.count === 'number')) : null;
    if (!rows || typeof b.words !== 'string' || typeof b.yes !== 'string') return null;
    return { on: b.on === true, province: typeof b.province === 'string' ? b.province : null, checkedInToday: b.checkedInToday === true, counted: b.counted === true,
      national: typeof b.national === 'number' ? b.national : null, provinces: rows, words: b.words, yes: b.yes };
  };
  async function load() {
    view = 'loading';
    const r = await read(fetch, '/api/map');
    if (r.state !== 'ok') { view = r.state; return; }
    const m = shape(r.body);
    if (!m) { view = 'error'; return; }
    map = m; pick = m.province ?? ''; view = 'ok';
  }
  onMount(() => { mounted = true; void load(); });

  async function say(words: string) { said = ''; await tick(); said = words; }
  /** His yes goes with its province; his no; or, with 'move', only a new province, which the server never reads as a yes (F154:
   *  he may have stopped it on another page since this one opened). */
  async function set(want: boolean | 'move') {
    if (!map || busy) return;
    busy = true; failed = '';
    const r = await send(fetch, 'POST', '/api/map', want === 'move' ? { province: pick || null } : want ? { on: true, province: pick || null } : { on: false });
    busy = false;
    if (!r.ok) {
      if (r.reason === 'stopped') { map = { ...map, on: false, province: null }; pick = ''; }
      failed = r.reason === 'offline' ? "No signal, so nothing changed. Try again when you have signal."
        : r.reason === 'rate_limited' ? 'Too many changes in a short time. Nothing changed. Try again in a few minutes.'
        : r.reason === 'stopped' ? 'You stopped being counted after this page opened, so your province was not saved. You are still not counted.'
        : r.reason === 'signed_out' ? 'You are signed out, so nothing changed. Sign in and try again.'
        : "We couldn't save that. Nothing changed.";
      await tick(); document.getElementById('map-failed')?.focus();
      return;
    }
    const was = map.on;
    map = { ...map, on: r.body.on === true, province: typeof r.body.province === 'string' ? r.body.province : null };
    pick = map.province ?? '';
    await say(!map.on ? 'Stopped. Your next check-in is not counted, and your province is erased.'
      : !was ? (map.checkedInToday ? 'Saved. You are counted from your next check-in, not today\'s.' : 'Saved. Your next check-in is counted.')
      : 'Saved.');
    document.getElementById('mine')?.focus();
  }
  const shown = $derived(!!map && (map.checkedInToday || notToday));
  const n = (c: number | null) => (c === null ? 'Too few to show' : `About ${c}`);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="map" data-screen-code="A13" data-no-pins="true" data-map={view} data-revealed={shown ? 'true' : 'false'}>
    <h1>{copy.title}</h1>
    <p class="lede">Provinces only, never closer. Only men who said yes are counted, and no name or feeling is in the count.</p>

    {#if view !== 'ok'}
      <PageState state={view} what="the Majita map" retry={load}/>
    {:else if map}
      {#if !shown}
        <section class="panel" aria-label="Today's numbers wait until you have checked in">
          <p>Today's numbers stay hidden until you check in, or say "Not today", so the crowd never nudges your own answer.</p>
          <div class="acts">
            <a class="lk-btn wide" href="/?screen=home&overlay=checkin">Check in now</a>
            <button type="button" class="lk-btn ghost wide" data-action="a13.notToday" disabled={!mounted} onclick={async () => { notToday = true; await tick(); document.getElementById('today')?.focus(); }}>Not today, show me the map</button>
          </div>
        </section>
      {:else}
        <section class="panel" aria-labelledby="today">
          <h2 id="today" tabindex="-1" class="lk-label">South Africa today</h2>
          <p class="nat" data-national>{map.national === null ? 'Too few check-ins to show a number yet.' : `About ${map.national} majita checked in today.`}</p>
          <p class="meta">Numbers are rounded to the nearest 5. Fewer than 10 is never shown, so no man can be picked out.</p>
        </section>
        <table class="prov-table">
          <caption class="sr-only">Check-ins today by province, rounded; fewer than 10 is not shown</caption>
          <thead><tr><th scope="col">Province</th><th scope="col">Checked in today</th></tr></thead>
          <tbody>
            {#each map.provinces as row (row.province)}
              <tr><th scope="row">{row.province}</th><td class:suppressed={row.count === null}>{n(row.count)}</td></tr>
            {/each}
          </tbody>
        </table>
      {/if}

      <section class="panel" aria-labelledby="mine" data-mine={map.on ? 'on' : 'off'}>
        <h2 id="mine" tabindex="-1" class="lk-label">Count me on the map</h2>
        <p data-mine-state><strong>{map.on ? 'On.' : 'Off.'}</strong> {map.on ? (map.province ? `You are counted in ${map.province} on a day you check in.` : 'You are counted for the country only, on a day you check in.') : 'Your check-ins are not counted on the map.'}</p>
        {#if map.on && map.checkedInToday}<p class="meta" data-counted>{map.counted ? "Today's check-in was counted." : "Today's check-in was not counted. Your next one will be."}</p>{/if}
        {#if !map.on}<p class="words" data-words>{map.words}</p>{/if}
        <label class="fld" for="prov">Your province (you can leave it out)
          <select id="prov" bind:value={pick} disabled={!mounted || busy}>
            <option value="">I'd rather not say</option>
            {#each map.provinces as row (row.province)}<option value={row.province}>{row.province}</option>{/each}
          </select>
        </label>
        {#if failed}<p id="map-failed" class="err" role="alert" tabindex="-1">{failed}</p>{/if}
        <div class="acts">
          {#if !map.on}
            <button type="button" class="lk-btn wide" data-action="a13.yes" disabled={!mounted || busy} onclick={() => set(true)}>{busy ? 'Saving…' : map.yes}</button>
          {:else}
            <button type="button" class="lk-btn wide" data-action="a13.province" disabled={!mounted || busy || pick === (map.province ?? '')} onclick={() => set('move')}>{busy ? 'Saving…' : 'Save my province'}</button>
            <button type="button" class="lk-btn ghost wide" data-action="a13.stop" disabled={!mounted || busy} onclick={() => set(false)}>Stop counting me</button>
          {/if}
        </div>
        <p class="meta" role="status" data-said>{said}</p>
        <p class="meta"><a href="/privacy/receipts">See what you said yes to</a></p>
      </section>
    {/if}

    <a class="help-bar" href="/help" data-sveltekit-reload>
      <Icon name="circle-alert" size={18}/>
      <span>{copy.helpLine}</span>
    </a>

    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .map { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .nat { font-weight: 700; font-size: calc(17px * var(--lk-a)); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .prov-table { width: 100%; table-layout: fixed; border-collapse: collapse; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); overflow: hidden; }
  .prov-table th, .prov-table td { padding: 12px 10px; text-align: left; overflow-wrap: anywhere; hyphens: auto; font-size: calc(14.5px * var(--lk-a)); line-height: 1.4; border-bottom: 1px solid var(--lk-hair); }
  .prov-table thead th { font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.04em; text-transform: uppercase; color: var(--t-muted); background: var(--t-wash); }
  .prov-table tbody tr:last-child th, .prov-table tbody tr:last-child td { border-bottom: 0; }
  .prov-table td.suppressed { color: var(--t-muted); font-style: italic; }
  .help-bar { min-height: 52px; padding: 12px 16px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: none; display: flex; align-items: center; gap: 8px; }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)) !important; }
  .words { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .fld { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .fld { min-width: 0; }
  .fld select { min-height: 48px; width: 100%; max-width: 100%; text-overflow: ellipsis; box-sizing: border-box; padding: 10px 12px; border-radius: var(--lk-radius-btn); border: 1px solid var(--t-line); background: var(--t-surface); color: var(--t-text); font: inherit; font-weight: 400; }
  .err { color: var(--t-text); font-weight: 700; }
  h2.lk-label { margin: 0; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
