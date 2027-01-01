<svelte:options css="injected" />
<!-- R11: E4 Expert dashboard in the approved look. HONEST SHELL (21 Nov seam: in-phone staff = website-look shell; every
     man's words and every decision open the native route; never a copy of server data on the phone). KEPT, all real:
     v.toggleOnCall (→ host.setOnCall when signed in), the queue rows' q.open (→ the real /expert claim view), v.goSession
     (→ host.openSession, his next real session thread). DROPPED (invented, no data-action, so no drift): the hardcoded
     "Dr Mokoena" name, the fabricated queue post text, the "14 / 2h / Fri 10:00" stats and the "on for 1h 40m" line — real
     counts belong to /api/staff/summary (a later commit), never faked here. Expert surface: plain copy, no kasi. -->
<script>
  import '$lib/look/look.css';
  import ProStop from '$lib/ProStop.svelte';
  import { proStop } from '$lib/pro-joining.js';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  const stop = $derived(proStop(v.join, 'expert')); // F330
  const num = (/** @type {unknown} */ n) => (Number.isFinite(n) ? n : null); // a count shows only when it is a real number — null, never 0
  const hhmm = (/** @type {number | undefined} */ t) => (t ? new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
</script>

<div class="lk" data-screen-label="E4 Expert dashboard">
  {#if stop}<ProStop {v} {stop} title="Your expert view" />{:else}
  <div class="top">
    <span class="ic" aria-hidden="true"><Icon name="shield" size={22} /></span>
    <div class="who"><div class="name" role="heading" aria-level="1">Your expert view <span class="badge">VERIFIED</span></div><p class="lk-meta">The real claim queue and your sessions open here.</p></div>
    <!-- U6a: the look's own colours (never a black block beside brown buttons). A toggle button keeps ONE name ("On call",
         review 8 Dec: a name that flips to "Off" reads "Off, not pressed"); the state is aria-pressed, a filled or hollow
         dot and the fill — never colour alone.
         State from the LABEL, which follows the server's switch (wire.js); the colour field could lag it when the demo's
         starting state differed from the server's. -->
    <button class="oncall" class:on={v.onCallLabel === 'On call'} aria-pressed={v.onCallLabel === 'On call'} data-action="toggleOnCall" onclick={v.toggleOnCall}><i class="pip" aria-hidden="true"></i>On call</button>
  </div>
  <div class="lk-scroll body" tabindex="0">
    {#if v.staff?.state === 'ok' && v.staff.mfaEnrolled === false}
      <a class="mfa" href="/mfa/enrol" data-sveltekit-reload>Turn on your second factor to use your expert tools <Icon name="chevron" size={16} /></a>
    {:else if v.staff}
      <div class="counts" role="status" aria-live="polite">
        {#if v.staff.state === 'ok' && v.staff.expert}
          {#if num(v.staff.expert.tier1Open) !== null}<span class="c"><b>{v.staff.expert.tier1Open}</b> waiting</span>{/if}
          {#if num(v.staff.expert.mineClaimed) !== null}<span class="c"><b>{v.staff.expert.mineClaimed}</b> yours</span>{/if}
          {#if num(v.staff.expert.bookingsToday) !== null}<span class="c"><b>{v.staff.expert.bookingsToday}</b> today</span>{/if}
          <span class="asof">as of {hhmm(v.staff.at)} · <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Refresh</button></span>
        {:else if v.staff.state === 'loading'}
          <span class="asof">Checking the queue…</span>
        {:else if v.staff.state === 'error'}
          <span class="asof">Couldn't load the counts. <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Try again</button></span>
        {/if}
      </div>
    {/if}
    <div class="lk-card lk-pad q">
      <div class="lk-label">Help requests waiting</div>
      <p class="lk-sub">A request is claimed, read and answered on the real expert view — never on this phone screen.</p>
      {#each v.expertQueue.slice(0, 1) as q}
        <button class="lk-btn wide" data-action="q.open" onclick={q.open}><Icon name="users" size={18} /> Open the help queue</button>
      {/each}
    </div>
    <button class="lk-card lk-pad row" data-action="goSession" onclick={v.goSession}>
      <span class="rtx"><b>Open my next session</b><small>Your session threads — he opens them, you never write first.</small></span>
      <Icon name="chevron" size={18} />
    </button>
    <!-- PR-20: a native page, like the help queue: questions are opened and answered there, never on this screen -->
    <a class="lk-card lk-pad row" href="/expert/questions" data-sveltekit-reload>
      <span class="rtx"><b>Questions for you</b><small>Men who picked you to answer one question in writing.</small></span>
      <Icon name="chevron" size={18} />
    </a>
    <!-- PR-40 (F261) -->
    <a class="lk-card lk-pad row" href="/expert/rallies" data-sveltekit-reload>
      <span class="rtx"><b>Rallies and pins</b><small>Open rallies no professional has written on, and a resource for a Fireside.</small></span>
      <Icon name="chevron" size={18} />
    </a>
    <p class="lk-meta foot">Order and size on the real view reflect how long a man has waited and how the post was flagged. No triage colours. Targets are set against this roster, not hospital bands.</p>
  </div>
  {/if}
</div>

<style>
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rel-sm); padding: 52px 20px 12px; } /* U6a: on call takes its own line when the title needs the room */
  .ic { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--t-surface); box-shadow: var(--lk-lift); }
  .who { flex: 1 1 200px; min-width: 0; }
  .name { font-weight: 700; font-size: calc(17px * var(--lk-a)); display: flex; flex-wrap: wrap; align-items: center; gap: var(--rel-xs); }
  .badge { font: 700 calc(10px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.06em; text-transform: uppercase; border: 1.5px solid var(--t-text); border-radius: 3px; padding: 2px 6px; }
  .oncall { min-height: 48px; margin-left: auto; padding: 0 14px; flex: none; display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); box-shadow: inset 0 0 0 1px var(--lk-hair); font: 700 calc(11.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; }
  .oncall.on { background: var(--w-ember); color: var(--w-on-ember); box-shadow: none; }
  .pip { width: 9px; height: 9px; flex: none; border-radius: 50%; box-shadow: inset 0 0 0 2px currentColor; }
  .oncall.on .pip { background: currentColor; }
  .body { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 8px 16px calc(40px * var(--lk-a)); }
  .counts { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; padding: 2px 4px; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .counts .c { color: var(--t-text); }
  .counts .c b { font-size: calc(19px * var(--lk-a)); font-weight: 700; font-variant-numeric: tabular-nums; }
  .asof { color: var(--t-muted); }
  .refresh { min-height: 44px; border: 0; background: transparent; color: var(--t-accent); font-weight: 600; font-size: calc(13px * var(--lk-a)); padding: 0; }
  .mfa { display: flex; align-items: center; gap: var(--rel-xs); min-height: 48px; padding: 12px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); text-decoration: none; }
  .q { display: flex; flex-direction: column; gap: 10px; }
  .q .lk-btn { margin-top: 2px; }
  .row { display: flex; align-items: center; gap: var(--rel-md); text-align: left; color: var(--t-text); text-decoration: none; min-height: 48px; }
  .rtx { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .rtx b { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .rtx small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .foot { line-height: 1.45; padding: 4px; }
</style>
