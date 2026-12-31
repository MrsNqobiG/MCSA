<!-- MS-26, X-13 (F392): one neutral line on his own phone. Its own page, not kept for no signal: nothing here works without it. His phone asks him only after his own tap. "Not now" is the same size as
     "Allow" and changes nothing else. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { read, send } from '$lib/recovered-client';

  type Phone = { h: string; label: string; added: string; gone: boolean };
  type Mine = { key: string | null; at: string; from: string; to: string; phones: Phone[] };
  let mine = $state<Mine | null>(null), view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let able = $state<'yes' | 'iphone' | 'no'>('yes'), here = $state(''), at = $state('18:00'), from = $state('22:00'), to = $state('07:00');
  let busy = $state(''), said = $state(''), wrong = $state(''), later = $state(false), box = $state<HTMLElement>();
  const HALVES = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  const phone = $derived(mine?.phones.find((p) => p.h === here && !p.gone)), others = $derived(mine?.phones.filter((p) => p.h !== here && !p.gone) ?? []);
  const SAY: Record<string, string> = {
    quiet: 'That time is inside your quiet hours. Pick another time, or change your quiet hours.', off: "MCSA can't send to phones yet. Nothing was turned on.",
    bad_phone: "This browser can't be used for this. Try Chrome, Firefox or Safari.", too_many: 'You have five phones on already. Stop one first.', signed_out: 'You are signed out. Sign in and try again.',
    not_sent: "The test didn't go out. Try again in a minute.", rate_limited: 'That was a lot of tries. Wait ten minutes.', offline: "MCSA didn't answer, so we don't know if it was saved. Check your signal and try again."
  };
  const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const inTime = <T,>(job: Promise<T>, ms: number): Promise<T | null> => Promise.race([job, new Promise<null>((ok) => setTimeout(() => ok(null), ms))]);
  const take = (b: Record<string, unknown>) => { mine = b as unknown as Mine; at = mine.at; from = mine.from; to = mine.to; };
  async function load() {
    view = 'loading';
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) able = /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'no';
    else {
      const reg = await inTime(navigator.serviceWorker.getRegistration().catch(() => undefined), 3000), s = await inTime(Promise.resolve(reg?.pushManager?.getSubscription()).catch(() => null), 3000);
      if (s) here = await hex(s.endpoint);
    }
    const r = await read(fetch, '/api/reminders');
    if (r.state === 'ok') take(r.body);
    view = r.state === 'not_found' ? 'error' : r.state;
  }
  onMount(load);
  async function ask(what: string, body: Record<string, unknown>, done: string) {
    busy = what; said = wrong = '';
    const r = await send(fetch, 'POST', '/api/reminders', { do: what, ...body });
    if (r.ok) { take(r.body); said = done; } else wrong = SAY[r.reason] ?? "That didn't work. Nothing changed. Try again.";
    busy = '';
    return r.ok;
  }
  async function allow() {
    if (busy || !mine?.key) return;
    busy = 'add'; said = wrong = '';
    try {
      if ((await Notification.requestPermission()) !== 'granted') { wrong = "Your phone doesn't let MCSA show anything. You can change that in your phone's settings for this app, then come back."; busy = ''; return; }
      const reg = await inTime(navigator.serviceWorker.ready, 20_000);
      if (!reg) throw new Error('no worker');
      let s = await reg.pushManager.getSubscription();
      if (s && mine.phones.some((p) => p.gone && p.h === here)) { await s.unsubscribe(); s = null; } // the push service dropped this one: a new address is needed
      s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: mine.key });
      here = await hex(s.endpoint);
      if (await ask('add', { subscription: JSON.parse(JSON.stringify(s)), at, from, to }, 'Turned on for this phone.')) { await tick(); box?.focus(); }
    } catch { wrong = "That didn't work. Check your signal and try again."; busy = ''; }
  }
  const change = () => { if (phone) void ask('times', { at, from, to }, 'Saved.'); };
</script>

{#snippet times()}
  <label>Tell me at<select bind:value={at} onchange={change}>{#each HALVES as t (t)}<option>{t}</option>{/each}</select></label>
  <div class="two">
    <label>Quiet from<select bind:value={from} onchange={change}>{#each HALVES as t (t)}<option>{t}</option>{/each}</select></label>
    <label>Quiet until<select bind:value={to} onchange={change}>{#each HALVES as t (t)}<option>{t}</option>{/each}</select></label>
  </div>
{/snippet}

<svelte:head><title>Tell me on my phone · Settings</title></svelte:head>
<HelpLink />
<LookPage>
<main class="phone" data-screen-code="MS-26" data-phone-state={phone ? 'on' : view === 'ok' && !mine?.key ? 'off_here' : view}>
  <h1 tabindex="-1" bind:this={box}>Tell me on my phone</h1>
  <p>One line, once a day, at the time you pick, and only if something is waiting for you. Also one before a session, if you switched that reminder on.</p>
  <p>It only ever says: <b>"You have something waiting in MCSA."</b> No names, and nothing about what it is.</p>
  {#if view === 'loading'}<p role="status" class="lk-wait">Looking at this phone…</p>
  {:else if view === 'signed_out'}<p>Sign in to turn this on.</p>
  {:else if view === 'error' || !mine}<p role="alert">We couldn't look that up. Check your signal.</p><button type="button" class="lk-btn ghost" onclick={load}>Try again</button>
  {:else if phone}
    <p><b>On for this phone.</b></p>
    {@render times()}
    <button type="button" class="lk-btn ghost" aria-disabled={!!busy} onclick={() => { if (!busy) void ask('test', { h: here }, 'Test sent. It can take a minute to show.'); }}>{busy === 'test' ? 'Sending…' : 'Send a test'}</button>
    <button type="button" class="lk-btn ghost" aria-disabled={!!busy} onclick={() => { if (!busy) void ask('remove', { h: here }, 'Stopped. This phone shows nothing from now on.'); }}>Stop on this phone</button>
  {:else if !mine.key}<p><b>Not switched on yet.</b> MCSA can't send to phones today. What waits for you is in the app.</p>
  {:else if able === 'iphone'}<p>On an iPhone, MCSA must be on your Home Screen first. Open it from there and come back to this page.</p><a class="lk-btn ghost" href="/welcome/install/iphone">Show me how</a>
  {:else if able === 'no'}<p>This browser can't do it. Chrome, Firefox and Safari can.</p>
  {:else if later}<p>Fine. Nothing changed. You can turn it on here any time.</p><button type="button" class="lk-btn ghost" onclick={() => { later = false; }}>Look at it again</button>
  {:else}
    {@render times()}
    <div class="two"><button type="button" class="lk-btn" aria-disabled={!!busy} onclick={allow}>{busy === 'add' ? 'One moment…' : 'Allow'}</button><button type="button" class="lk-btn ghost" onclick={() => { later = true; }}>Not now</button></div>
  {/if}
  <p role="status">{said}</p>
  {#if wrong}<p role="alert">{wrong}</p>{/if}
  {#if others.length}<p>Also on:</p><ul>{#each others as p (p.h)}<li><span>{p.label}</span><button type="button" class="lk-btn ghost sm" aria-disabled={!!busy} onclick={() => { if (!busy) void ask('remove', { h: p.h }, `Stopped on that ${p.label}.`); }}>Stop on the {p.label}</button></li>{/each}</ul>{/if}
  <p class="small">It can come late, or not at all, so don't wait for it. Whoever holds this phone can see the line. When you log out, it stops on this phone.</p>
  <p class="small">Google, Apple or Mozilla carries it. They can see that MCSA sent something to this phone, never what it was about.</p>
  <a class="lk-btn ghost" href="/settings/notifications">Back to Notifications</a>
</main>
</LookPage>

<style>
  .phone { display: flex; flex-direction: column; gap: 12px; }
  .phone p { margin: 0; }
  label { display: flex; flex-direction: column; gap: 6px; font-weight: 700; flex: 1 1 120px; }
  select { min-height: 48px; font: inherit; padding: 0 12px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .two { display: flex; flex-wrap: wrap; gap: 10px; }
  .two .lk-btn { flex: 1 1 120px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0; }
  .small { color: var(--t-muted); }
</style>
