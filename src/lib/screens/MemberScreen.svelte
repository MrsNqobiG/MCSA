<!-- R8: A15 Member profile in the approved look. Today's words, Block, Report, the earned-message button, Give Respect,
     shared rooms, recent posts and every handler (v). Buttons that had no handler in the design still have none. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A15 Member profile" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="acts"><button class="quiet">Block</button><button class="quiet" data-action="reportMember" onclick={v.reportMember}><Icon name="flag" size={16} />Report</button></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="me">
      <span class="ring" style:--ring={v.member.mood}><img src={v.member.av} alt="" width="112" height="112" /></span>
      <div class="lk-title" role="heading" aria-level="1">{v.member.name}</div>
      <p class="lk-meta">{v.member.meta}</p>
      <p class="bio">{v.member.bio}</p>
      <div class="btns">
        <button class="lk-btn grow" style:background={v.member.msgBg} style:color={v.member.msgFg} data-action="member.message" onclick={v.member.message}>{v.member.msgLabel}</button>
        <button class="lk-btn ghost grow">Give Respect</button>
      </div>
    </div>
    <div class="lk-sec"><h2>Rooms you share</h2></div>
    <div class="lk-chips">{#each v.member.rooms as r}<span class="lk-chip quiet-chip">{r}</span>{/each}</div>
    <div class="lk-sec"><h2>Recent</h2></div>
    {#each v.member.posts as p}
      <article class="lk-card lk-pad post"><span class="lk-meta">{p.room} · {p.time}</span><p class="txt">{p.text}</p></article>
    {/each}
    <p class="lk-note">No follower counts, no reputation score. What he's said is the whole profile.</p>
  </div>
</div>

<style>
  .acts { margin-left: auto; display: flex; gap: var(--rel-xs); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; border: 0; border-radius: 3px; background: var(--t-wash); color: var(--t-text); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .me { display: flex; flex-direction: column; align-items: center; gap: var(--rel-xs); padding: 8px 20px 0; text-align: center; }
  .ring { width: 120px; height: 120px; border-radius: 50%; padding: 4px; background: var(--ring); margin-bottom: 8px; }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .bio { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; margin-top: 4px; }
  .btns { display: flex; gap: var(--rel-xs); width: 100%; margin-top: 10px; }
  .grow { flex: 1; min-width: 0; }
  .quiet-chip { box-shadow: none; background: var(--t-wash); cursor: default; }
  .post { display: flex; flex-direction: column; gap: 4px; }
  .post + .post { margin-top: 10px; }
  .txt { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
</style>
