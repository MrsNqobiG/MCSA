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
</script>

<div class="lk" data-screen-label="D2 Moderator queue">
  <div class="head"><div class="lk-title" role="heading" aria-level="1">Moderator</div><p class="lk-sub">Reactive only. Nothing here was read proactively.</p></div>
  <div class="lk-scroll body" tabindex="0">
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
  .grp { display: flex; flex-direction: column; gap: 10px; }
  .acts { display: flex; gap: var(--rel-xs); }
  .acts .lk-btn { flex: 1; }
  .row { display: flex; align-items: center; gap: var(--rel-md); text-align: left; color: var(--t-text); }
  .rtx { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .rtx b { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .rtx small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .foot { line-height: 1.45; padding: 4px; }
</style>
