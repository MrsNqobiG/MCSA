<!-- R11: E4 Expert dashboard in the approved look. HONEST SHELL (21 Nov seam: in-phone staff = website-look shell; every
     man's words and every decision open the native route; never a copy of server data on the phone). KEPT, all real:
     v.toggleOnCall (→ host.setOnCall when signed in), the queue rows' q.open (→ the real /expert claim view), v.goSession
     (→ host.openSession, his next real session thread). DROPPED (invented, no data-action, so no drift): the hardcoded
     "Dr Mokoena" name, the fabricated queue post text, the "14 / 2h / Fri 10:00" stats and the "on for 1h 40m" line — real
     counts belong to /api/staff/summary (a later commit), never faked here. Expert surface: plain copy, no kasi. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="E4 Expert dashboard">
  <div class="top">
    <span class="ic" aria-hidden="true"><Icon name="shield" size={22} /></span>
    <div class="who"><div class="name" role="heading" aria-level="1">Your expert view <span class="badge">Verified</span></div><p class="lk-meta">The real claim queue and your sessions open here.</p></div>
    <button class="oncall" class:on={v.onCallBg === 'var(--t-text)'} style:background={v.onCallBg} style:color={v.onCallFg} data-action="toggleOnCall" onclick={v.toggleOnCall}>{v.onCallLabel}</button>
  </div>
  <div class="lk-scroll body" tabindex="0">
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
    <p class="lk-meta foot">Order and size on the real view reflect how long a man has waited and how the post was flagged. No triage colours. Targets are set against this roster, not hospital bands.</p>
  </div>
</div>

<style>
  .top { display: flex; align-items: center; gap: var(--rel-sm); padding: 52px 20px 12px; }
  .ic { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--t-surface); box-shadow: var(--lk-lift); }
  .who { flex: 1; min-width: 0; }
  .name { font-weight: 700; font-size: calc(17px * var(--lk-a)); display: flex; align-items: center; gap: var(--rel-xs); }
  .badge { font: 700 calc(10px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.06em; text-transform: uppercase; border: 1.5px solid var(--t-text); border-radius: 3px; padding: 2px 6px; }
  .oncall { min-height: 48px; padding: 0 14px; flex: none; border: 1.5px solid var(--t-text); border-radius: 3px; background: transparent; color: var(--t-text); font-weight: 700; font-size: calc(12px * var(--lk-a)); }
  .body { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 8px 16px calc(40px * var(--lk-a)); }
  .q { display: flex; flex-direction: column; gap: 10px; }
  .q .lk-btn { margin-top: 2px; }
  .row { display: flex; align-items: center; gap: var(--rel-md); text-align: left; color: var(--t-text); }
  .rtx { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .rtx b { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .rtx small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .foot { line-height: 1.45; padding: 4px; }
</style>
