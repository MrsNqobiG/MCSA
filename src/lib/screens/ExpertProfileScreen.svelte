<svelte:options css="injected" />
<!-- R8: A23 Expert profile in the approved look. Today's words, facts, Book a session, Message and handlers (v). The
     council and registration line is never cut off (7 Nov). G122: it keeps
     its cards (operator, 26 Dec); a long name or fact takes another line at large text. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import { EXPERT_WORDS } from '$lib/mockup/expert-words.js';
  let { v } = $props();
  const said = $derived(EXPERT_WORDS[v.expert.words] ?? v.expert); // L1112: a sample expert's words come with this screen; a real one's come from MCSA
</script>

<div class="lk" data-screen-label="A23 Expert profile" data-motion>
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll" tabindex="0">
    <div class="me">
      <img class="big" src={v.expert.av} alt="" width="104" height="104" />
      <div class="nm"><span class="lk-title" role="heading" aria-level="1">{v.expert.real?.name ?? v.expert.name}</span><span class="verified">VERIFIED{v.expert.real ? ` · ${v.expert.real.council}` : ''}</span></div>
      <p class="role">{v.expert.role}{v.expert.real ? ` · here as ${v.expert.name}` : ''}</p>
      <p class="bio">{said.bio}</p>
    </div>
    <div class="lk-card facts">{#each said.facts as fc}<div><span class="lk-meta">{fc.label}</span><b>{fc.value}</b></div>{/each}{#if v.expert.real}<div data-host="number"><span class="lk-meta">{v.expert.real.council} number</span><b>{v.expert.real.number}</b></div>{/if}</div>
    <div class="lk-card lk-pad how"><span class="lk-label">How he works</span><p>{said.how}</p></div>
    {#if v.expert.topics?.length}<div class="lk-card lk-pad how" data-host="topics"><span class="lk-label">Can help with</span><p>{v.expert.topics.join(', ')}</p></div>{/if}
    <div class="btns">
      <button class="lk-btn wide" data-action="goBook" onclick={v.goBook}>Book a session</button>
      <button class="lk-btn ghost wide" data-action="messageExpert" onclick={v.messageExpert}>Message</button>
    </div>
    <p class="lk-note">What you say to an expert stays between you. Nothing from a session goes back to the rooms.</p>
  </div>
</div>

<style>
  .me { display: flex; flex-direction: column; align-items: center; gap: var(--rel-xs); padding: 4px 24px 18px; text-align: center; }
  .me .lk-title { max-width: 100%; overflow-wrap: anywhere; min-width: 0; }
  .big { width: 104px; height: 104px; border-radius: 50%; box-shadow: var(--lk-lift-hi); margin-bottom: 8px; }
  .nm { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: var(--rel-xs); }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; text-transform: uppercase; }
  .role { font-weight: 600; font-size: calc(14.5px * var(--lk-a)); overflow-wrap: anywhere; }
  .bio { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; margin-top: 4px; }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(120px * var(--lk-a))), 1fr)); }
  .facts div { min-width: 0; padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; }
  .facts b { font-weight: 600; font-size: calc(15px * var(--lk-a)); overflow-wrap: anywhere; }
  .how { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
  .how p { font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .btns { display: flex; flex-direction: column; gap: var(--rel-xs); padding: 18px 16px 0; }
</style>
