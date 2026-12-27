<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MJ-24 Your week in check-ins (F46). Off until he turns it on; on this phone only. It never says up or down, never counts a day
     as missed, and its words go by how many days he tapped, never by which face. Help is always one line away, whatever he tapped. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Face from '$lib/look/Face.svelte';
  import copy from '../../../../../config/week-checkins.v0.json';
  import { read } from '$lib/recovered-client';
  import { moods } from '$lib/generated/tokens';
  import { lastDays, readWeek, turnOff, turnOn } from '$lib/week-store.js';

  let week = $state<Awaited<ReturnType<typeof readWeek>> | 'error' | null>(null);
  let days = $state<string[]>([]);
  let away = $state(false); // his sign-in here has ended: somebody else may be holding this phone
  let agreed = $state(true); // his health consent, as last heard
  let busy = $state(false), said = $state(''), wrong = $state(''), title = $state<HTMLElement>();
  const mood = (day: string) => (week && week !== 'error' ? moods.find((m) => m.id === (week as { taps: Record<string, string> }).taps[day]) : undefined);
  const count = $derived(week && week !== 'error' ? Object.keys(week.taps).length : 0);
  const word = $derived(count >= 5 ? copy.many : count > 1 ? copy.some : copy.one);
  const name = (day: string, i: number) => (i === 0 ? 'Today' : i === 1 ? 'Yesterday' : new Intl.DateTimeFormat('en-ZA', { weekday: 'long', timeZone: 'UTC' }).format(new Date(day)));

  async function load() {
    try { days = lastDays(); week = await readWeek(); } catch { week = 'error'; }
  }
  /** true: he agrees now. false: he does not. null: no answer */
  async function consent(): Promise<boolean | null | 'signed_out'> {
    const r = await read(fetch, '/api/consent');
    if (r.state === 'signed_out') return r.state;
    return r.state === 'ok' ? (r.body.feelings as { granted?: boolean } | null)?.granted === true : null;
  }
  async function start() {
    if (busy) return;
    busy = true; said = wrong = '';
    const yes = await consent();
    if (yes === true) {
      try { await turnOn(); await load(); said = copy.nowOn; } catch { wrong = copy.notKept; }
    } else if (yes === false) agreed = false;
    else if (yes === null) wrong = copy.noAnswer;
    else away = true;
    busy = false;
    if (!wrong) { await tick(); title?.focus(); }
  }
  async function stop() {
    if (busy) return;
    busy = true; said = wrong = '';
    if (await turnOff().catch(() => false)) { await load(); said = copy.nowOff; await tick(); title?.focus(); } else wrong = copy.notCleared;
    busy = false;
  }
  onMount(async () => {
    // his faces show only once MCSA has said he is still signed in here; with no signal, or a slow one, after 3 seconds
    const asked = consent(), heard = asked.then((yes) => { away = yes === 'signed_out'; });
    await Promise.race([heard, new Promise((ok) => setTimeout(ok, 3000))]);
    await load();
    // withdrawn, here or on another phone: this goes too (POPIA s11(2)(b)). No answer changes nothing
    if (week && week !== 'error' && week.on && (await asked) === false) { agreed = false; if (await turnOff().catch(() => false)) await load(); else wrong = copy.notCleared; }
  });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>
<svelte:document onvisibilitychange={() => { if (document.visibilityState === 'visible' && days[0] !== lastDays()[0]) void load(); }} />

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="MJ-24" data-state={week === null ? 'loading' : week === 'error' ? 'error' : away ? 'away' : week.on ? 'on' : 'off'}>
    <h1 tabindex="-1" bind:this={title}>{copy.title}</h1>
    {#if week === null || week === 'error'}
      <PageState state={week ?? 'loading'} what="your week" retry={load}/>
    {:else if away}
      <p class="lede">{copy.away}</p>
      <a class="lk-btn wide" href="/signin?next=/majita/week/check-ins" data-sveltekit-reload>Sign in</a>
    {:else if week.on}
      <p class="lede">{copy.leadOn}</p>
      {#if count}<p class="word">{word.replace('{n}', String(count))}</p>{:else}<p class="word">{copy.empty}</p>{/if}
      <ol aria-label="The last 7 days">
        {#each days as day, i (day)}
          {@const m = mood(day)}
          <li class:none={!m}><span>{name(day, i)}</span>{#if m}<span class="tap"><Face id={m.id} color="var(--mood-{m.id})" big /><span class="w">{m.label}</span></span>{:else}<span class="tap">{copy.none}</span>{/if}</li>
        {/each}
      </ol>
      {#if week.unreadable}<p class="meta" role="note">{copy.unreadable}</p>{/if}
      <p class="meta">{copy.heavy} <a href="/help" data-sveltekit-reload>{copy.heavyLink}</a></p>
      <button class="lk-btn wide ghost" data-action="mj24.off" aria-disabled={busy} onclick={stop}>{busy ? 'One moment…' : copy.off}</button>
    {:else}
      <p class="lede">{copy.leadOff}</p>
      <ul>{#each copy.points as p}<li>{p}</li>{/each}</ul>
      {#if agreed}<button class="lk-btn wide" data-action="mj24.on" aria-disabled={busy} onclick={start}>{busy ? 'One moment…' : copy.on}</button>
      {:else}<p class="need">{copy.needConsent}</p><a class="lk-btn wide" href="/?screen=privacy" data-sveltekit-reload>{copy.toPrivacy}</a>{/if}
    {/if}
    <p class="meta" role="status">{said}</p>
    <p class="wrong" role="alert">{wrong}</p>
    <a class="quiet" href="/majita/week">Back to Your week</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { text-wrap: balance; }
  h1:focus { outline: none; }
  p { margin: 0; overflow-wrap: anywhere; }
  .word { text-wrap: balance; font: 500 min(calc(34px * var(--lk-a)), 12vw) / 1.15 var(--lk-display); }
  ol { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--lk-hair); }
  ol li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; min-height: 60px; padding: 4px 0; border-bottom: 1px solid var(--lk-hair); font-size: calc(15px * var(--lk-a)); font-weight: 600; }
  ol li:last-child { border-bottom: 0; }
  /* L1510: today stands larger because it is today, whatever he tapped: size never says anything about the face */
  ol li > span:first-child { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); font-synthesis: none; }
  ol li:first-child { min-height: 88px; }
  ol li:first-child > span:first-child { font-size: min(calc(32px * var(--lk-a)), 12vw); }
  ol li:first-child .w { font-size: calc(18px * var(--lk-a)); }
  .none, .meta { color: var(--t-muted); font-weight: 400; }
  .tap { display: inline-flex; align-items: center; gap: 10px; }
  .w { min-width: 3.6em; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; line-height: 1.45; }
  .meta { font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .meta:empty, .wrong:empty { height: 0; margin-top: calc(-1 * var(--rel-md)); }
  .meta a, .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .need, .wrong { font-weight: 700; line-height: 1.45; }
  .quiet { align-self: flex-start; font-size: calc(14px * var(--lk-a)); }
</style>
