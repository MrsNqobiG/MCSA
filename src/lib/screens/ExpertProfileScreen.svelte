<svelte:options css="injected" />
<!-- R8: A23 Expert profile in the approved look. Today's words, facts, Book a session, Message and handlers (v). The
     council and registration line is never cut off (7 Nov). G122
     (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk lk-open" data-screen-label="A23 Expert profile" data-motion>
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll" tabindex="0">
    <div class="me">
      <img class="big" src={v.expert.av} alt="" width="168" height="168" />
      <div class="nm"><span class="lk-title" role="heading" aria-level="1">{v.expert.name}</span><span class="verified">VERIFIED</span></div>
      <p class="role">{v.expert.role}</p>
      <p class="bio">{v.expert.bio}</p>
    </div>
    <div class="facts">{#each v.expert.facts as fc}<div><span class="lk-meta">{fc.label}</span><b>{fc.value}</b></div>{/each}</div>
    <div class="how"><span class="lk-label">How he works</span><p>{v.expert.how}</p></div>
    <div class="btns">
      <button class="lk-btn wide" data-action="goBook" onclick={v.goBook}>Book a session</button>
      <button class="lk-btn ghost wide" data-action="messageExpert" onclick={v.messageExpert}>Message</button>
    </div>
    <p class="lk-note">What you say to an expert stays between you. Nothing from a session goes back to the rooms.</p>
  </div>
</div>

<style>
  .me { display: flex; flex-direction: column; align-items: flex-start; gap: var(--rel-xs); padding: 4px var(--lk-m) 24px; }
  .me .lk-title { font-size: min(calc(40px * var(--lk-a)), 15vw); overflow-wrap: anywhere; min-width: 0; }
  .big { width: 168px; height: 168px; border-radius: 50%; margin-bottom: 8px; }
  .nm { display: flex; align-items: center; flex-wrap: wrap; gap: var(--rel-xs); }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; text-transform: uppercase; }
  .role { font-weight: 600; font-size: calc(14.5px * var(--lk-a)); overflow-wrap: anywhere; }
  .bio { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; margin-top: 4px; }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(calc(120px * var(--lk-a)), 1fr)); margin-inline: var(--lk-m); border-block: 1px solid var(--lk-hair); }
  .facts div { padding: 14px 12px 14px 0; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .facts b { font-weight: 600; font-size: calc(15px * var(--lk-a)); overflow-wrap: anywhere; }
  .how { display: flex; flex-direction: column; gap: 6px; padding: 20px var(--lk-m) 0; }
  .how p { font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .btns { display: flex; flex-direction: column; gap: var(--rel-xs); padding: 24px var(--lk-m) 0; }
</style>
