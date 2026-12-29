<!-- F31 (A4, C33): the Today card, first on Home: what waits on him (GET /api/today), and his next step, which is read here
     on his phone and never sent. It names no professional and shows none of his private words: Home is what the man next
     to him sees. Fetched with Home, so a visitor does not pay for it. -->
<script module lang="ts">
  let met = false; // F408 (ON-24): once each time the app opens, not each time he is back on Home
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { read } from '$lib/recovered-client';
  import { AREA_STORAGE_KEY, areaFromStorage } from '$lib/profile-settings.js';

  type Ask = { study: string; title: string; by: string; q: number; day: string; ask: string; choices: string[] };
  let { busy = false }: { busy?: boolean } = $props(); // his check-in just went in: no study asks him anything beside it
  let ask = $state<Ask | null>(null);
  const Study = () => import('./StudyQuestion.svelte');
  type Item = { kind: string; text: string; at: string | null; href: string };
  const ICON: Record<string, string> = { session: 'clock', huddle: 'users', notice: 'flag', talk: 'mail', rally: 'users', cosign: 'shield', card: 'users', step: 'book' };
  const SHOWN = 4;
  let hello = $state(''), work = $state<{ from: string; on: boolean } | null>(null);
  let view = $state<'loading' | 'ok' | 'error' | 'signed_out'>('loading');
  let items = $state<Item[]>([]), step = $state(false), all = $state(false), due = $state(''), timer: ReturnType<typeof setTimeout> | undefined;
  // F48: his own reminder comes first and says nothing about the Plan: Home is what the man next to him sees
  const list = $derived(due ? [{ kind: 'step', text: 'A reminder you set', at: null, href: due }, ...items] : step ? [...items, { kind: 'step', text: 'Your next step', at: null, href: '/goals' }] : items);
  const when = (at: string) => new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(at));
  const line = (i: Item) => (i.at && !/ on now$/.test(i.text) ? `${i.text}, ${when(i.at)}` : i.text);

  // F452 (X-10): the soonest cut in the area he picked. One line, for the page it opens has them all; it names no place, for the man next to him reads Home too
  function near(cuts: { province: string | null; from: string }[] = []): Item[] {
    let area = '';
    try { area = areaFromStorage(localStorage.getItem(AREA_STORAGE_KEY)); } catch { /* storage blocked: no area, no line */ }
    const c = area && cuts.find((x) => x.province === null || x.province === area);
    if (!c) return [];
    return [{ kind: 'cut', text: Date.parse(c.from) <= Date.now() ? 'A power cut near you is on now' : 'A power cut near you', at: c.from, href: '/settings/area' }];
  }
  async function load() {
    const r = await read(fetch, '/api/today');
    if (r.state === 'ok' && Array.isArray(r.body.items)) {
      const got = [...(r.body.items as Item[]), ...near(r.body.cuts as undefined)];
      items = [...got.filter((i) => i.at).sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!)), ...got.filter((i) => !i.at)]; // what has a time first, soonest first
      work = (r.body.work as typeof work) ?? null;
      ask ??= (r.body.ask as Ask | null) ?? null; if (!met) hello = r.body.hello as string; met = true; view = 'ok';
    }
    else if (r.state === 'signed_out') view = 'signed_out';
    else if (view !== 'ok') view = 'error'; // what is on the screen stays
  }
  async function nextStep() {
    try {
      const [{ loadGoals }, { doneOn, reminderToday }] = await Promise.all([import('$lib/goals-store.js'), import('$lib/goals.js')]);
      const { goals } = await loadGoals(), now = Date.now();
      step = goals.some(({ goal }) => goal.status === 'active' && !doneOn(goal, now));
      const times = goals.flatMap(({ id, goal }) => { const at = reminderToday(goal, now); return at === null ? [] : [{ id, at }]; });
      const here = times.filter((t) => t.at <= now), d = new Date(now);
      const next = Math.min(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(), ...times.filter((t) => t.at > now).map((t) => t.at)); // or midnight: a new day
      due = here.length > 1 ? '/better-man/plans' : here.length ? '/better-man/plans/' + here[0].id : '';
      clearTimeout(timer);
      if (goals.length && !gone) timer = setTimeout(nextStep, next - now + 500); // Home is open when its time comes
    } catch { step = false; due = ''; } // the store can't be opened here: the goals page says so
  }
  let gone = false;
  onMount(() => {
    let last = performance.now();
    void load(); void nextStep();
    const back = () => { if (document.visibilityState === 'visible' && performance.now() - last > 2000) { last = performance.now(); void load(); void nextStep(); } };
    document.addEventListener('visibilitychange', back); addEventListener('online', back);
    return () => { gone = true; clearTimeout(timer); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); };
  });
</script>

{#if view !== 'signed_out'}
<section class="lk-card today-card" aria-labelledby="today-h" data-today={view}>
  <h2 id="today-h">Today</h2>
  {#if hello}<p>{hello}</p>{/if}
  {#if list.length}
    <ul id="today-list">{#each all ? list : list.slice(0, SHOWN) as i (i.kind + i.href)}<li><a href={i.href}><Icon name={ICON[i.kind] ?? 'bell'} size={18} /><span>{line(i)}</span></a></li>{/each}</ul>
    {#if list.length > SHOWN}<button class="lk-btn ghost sm" aria-expanded={all} aria-controls="today-list" onclick={() => { all = !all; }}>{all ? 'Show fewer' : `Show ${list.length - SHOWN} more`}</button>{/if}
  {/if}
  <p role="status">{#if view === 'loading'}Looking for what is waiting…{:else if view === 'error'}We could not get what is waiting for you. Check your signal.{:else if !list.length}Nothing is waiting on you.{/if}</p>
  {#if work}<a href="/system/maintenance"><Icon name="clock" size={18} /><span>{work.on ? 'We are working on the app now' : `Work on the app is planned, ${when(work.from)}`}</span></a>{/if}
  {#if view === 'error'}<button class="lk-btn ghost sm" onclick={load}>Try again</button>{/if}
</section>
{#if ask && !busy}{#await Study() then Q}<Q.default {ask} />{:catch}<!-- no signal: the question waits for the next time -->{/await}{/if}
{/if}

<style>
  .today-card { display: flex; flex-direction: column; gap: 6px; width: calc(100% - 32px); min-height: 92px; padding: 14px 18px; }
  h2 { margin: 0; font: 500 calc(21px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; }
  li + li { border-top: 1px solid var(--lk-hair); }
  a { display: flex; align-items: center; gap: 10px; min-height: 48px; color: var(--t-text); font-weight: 600; font-size: calc(15px * var(--lk-a)); text-decoration: none; }
  a :global(svg) { flex: none; } /* a long line never squeezes its icon */
  a span { min-width: 0; overflow-wrap: anywhere; }
  p { margin: 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  p:empty { display: none; }
  button { align-self: flex-start; }
</style>
