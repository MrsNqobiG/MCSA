<svelte:options css="injected" />
<!-- R11: D2 Moderator queue in the approved look. HONEST SHELL (21 Nov seam: in-phone staff = website-look shell; every
     report, rally request and decision opens the native /moderate or /review, where the "why" checkpoint lives once; never
     a phone-only copy). KEPT, all real: v.modStats' ms.go (→ /moderate), v.rallyRequests' rq.approve / rq.decline (→
     /moderate), v.goEscalation (→ /review). DROPPED: f.pick (a filter over a demo queue — the real queue is filtered on
     /moderate; declared in the SCREEN SEAM), the fabricated queue posts and their dead Remove/Keep buttons (no data-action),
     the invented counts and the "on for 1h 40m" line — real counts belong to /api/staff/summary (a later commit). Plain copy. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  const num = (/** @type {unknown} */ n) => (Number.isFinite(n) ? n : null); // a count shows only when it is a real number — null, never 0
  const hhmm = (/** @type {number | undefined} */ t) => (t ? new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
</script>

<div class="lk" data-screen-label="D2 Moderator queue">
  <div class="head"><div class="lk-title" role="heading" aria-level="1">Moderator</div><p class="lk-sub">Reactive only. Nothing here was read proactively.</p></div>
  <div class="lk-scroll body" tabindex="0">
    {#if v.staff?.state === 'ok' && v.staff.mfaEnrolled === false}
      <a class="mfa" href="/mfa/enrol" data-sveltekit-reload>Turn on your second factor to use your moderator tools <Icon name="chevron" size={16} /></a>
    {:else if v.staff}
      <div class="counts" role="status" aria-live="polite">
        {#if v.staff.state === 'ok'}
          {#if num(v.staff.moderate?.reports) !== null}<span class="c"><b>{v.staff.moderate.reports}</b> reports</span>{/if}
          {#if num(v.staff.moderate?.rallies) !== null}<span class="c"><b>{v.staff.moderate.rallies}</b> rally requests</span>{/if}
          {#if num(v.staff.moderate?.words) !== null}<span class="c"><b>{v.staff.moderate.words}</b> words</span>{/if}
          {#if num(v.staff.review?.open) !== null}<span class="c"><b>{v.staff.review.open}</b> to review</span>{/if}
          <span class="asof">as of {hhmm(v.staff.at)} · <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Refresh</button></span>
        {:else if v.staff.state === 'loading'}
          <span class="asof">Checking the queue…</span>
        {:else if v.staff.state === 'error'}
          <span class="asof">Couldn't load the counts. <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Try again</button></span>
        {/if}
      </div>
    {/if}
    <div class="lk-card lk-pad grp">
      <div class="lk-label">Reports and rooms</div>
      <p class="lk-sub">Reports are read and decided on the moderation page, where the reason for every action is recorded.</p>
      {#each v.modStats.slice(0, 1) as ms}
        <button class="lk-btn wide" data-action="ms.go" onclick={ms.go}><Icon name="shield" size={18} /> Open the moderation queue</button>
      {/each}
    </div>
    {#each v.rallyRequests.slice(0, 1) as rq}
      <div class="lk-card lk-pad grp">
        <div class="lk-label">Rally requests</div>
        <p class="lk-sub">A man asked to open words in a room. Decide it on the moderation page — his words open there, not here.</p>
        <div class="acts">
          <button class="lk-btn" data-action="rq.approve" onclick={rq.approve}>Open words</button>
          <button class="lk-btn ghost" data-action="rq.decline" onclick={rq.decline}>Keep it to stickers</button>
        </div>
      </div>
    {/each}
    <button class="lk-card lk-pad row" data-action="goEscalation" onclick={v.goEscalation}>
      <span class="rtx"><b>Escalate a distress disclosure</b><small>Opens the review page — distress is never handled in the abuse queue.</small></span>
      <Icon name="chevron" size={18} />
    </button>
    <p class="lk-meta foot">A room going quiet matters more than a room going loud. Quiet rooms get a mentor visit, not a warning.</p>
  </div>
</div>

<style>
  .head { padding: 52px 20px 12px; display: flex; flex-direction: column; gap: 6px; }
  .body { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 8px 16px calc(40px * var(--lk-a)); }
  .counts { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; padding: 2px 4px; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .counts .c { color: var(--t-text); }
  .counts .c b { font-size: calc(19px * var(--lk-a)); font-weight: 700; font-variant-numeric: tabular-nums; }
  .asof { color: var(--t-muted); }
  .refresh { min-height: 44px; border: 0; background: transparent; color: var(--t-accent); font-weight: 600; font-size: calc(13px * var(--lk-a)); padding: 0; }
  .mfa { display: flex; align-items: center; gap: var(--rel-xs); min-height: 48px; padding: 12px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); text-decoration: none; }
  .grp { display: flex; flex-direction: column; gap: 10px; }
  /* U6a: stacked, full width: each choice fits on one line instead of two cramped all-caps halves */
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .grp .lk-btn { text-wrap: balance; line-height: 1.25; }
  .row { display: flex; align-items: center; gap: var(--rel-md); text-align: left; color: var(--t-text); }
  .rtx { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .rtx b { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .rtx small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .foot { line-height: 1.45; padding: 4px; }
</style>
