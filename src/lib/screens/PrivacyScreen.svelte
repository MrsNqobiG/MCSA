<svelte:options css="injected" />
<!-- R10: S2 Privacy centre in the approved look. Today's words and handlers (v): the four consent switches (still real
     switches, announced as switches), Download your data, Blocked (G28: opens his real list, N37), Delete
     your data, and the logging line. Words unchanged (consent/privacy surface). G122
     (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  // U4: the same icons as A2b, in the same order (app, crisis, research, messages)
  const ICONS = /** @type {const} */ (['house', 'buoy', 'chart', 'mail']);
</script>

<div class="lk lk-open" data-screen-label="S2 Privacy centre">
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Your data. Your call.</div><p class="lk-sub">Same four switches as day one.</p></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-rows list">
      {#each v.consents as c, i}
        <button class="lk-row" data-action="c.toggle" onclick={c.toggle} role="switch" aria-checked={c.knobLeft === '23px'}>
          <span class="lead" aria-hidden="true"><Icon name={ICONS[i] ?? 'info'} /></span>
          <span class="tx"><b>{c.title}</b><small>{c.sub}</small></span>
          <span class="sword" data-state-word aria-hidden="true">{c.knobLeft === '23px' ? 'On' : 'Off'}</span>
          <span class="sw" class:on={c.knobLeft === '23px'} aria-hidden="true"><i></i></span>
        </button>
      {/each}
    </div>
    {#if v.feelingsConsent?.known}
      <!-- L709 (s11(2)(b)): the feelings special-information consent — its state, the wording version he agreed to, and
           withdraw (one honest confirmation, in a host panel) or give again (explicit). Its own data-action, plain buttons
           (never a c.toggle switch). Copy ⟦NEEDS-SOURCE⟧ in config/copy-overrides.v0.json. -->
      <div class="lk-card lk-pad feelings">
        <div class="lk-label">{v.feelingsCopy.title}</div>
        <p class="state" class:off={!v.feelingsConsent.granted}>{v.feelingsConsent.granted ? v.feelingsCopy.on : v.feelingsCopy.off}</p>
        {#if v.feelingsConsent.granted && v.feelingsConsent.version}<p class="ver lk-meta">{v.feelingsCopy.versionLabel} {v.feelingsConsent.version}</p>{/if}
        {#if v.feelingsConsent.granted}
          <button class="lk-btn wide ghost" data-action="feelings.withdraw" onclick={v.feelingsConsent.withdraw}>{v.feelingsCopy.withdrawCta}</button>
        {:else}
          <button class="lk-btn wide" data-action="feelings.grant" onclick={v.feelingsConsent.grant}>{v.feelingsCopy.grantCta}</button>
        {/if}
      </div>
    {/if}
    <div class="lk-rows list">
      <button class="lk-row" data-action="downloadData" onclick={v.downloadData}><span class="lead"><Icon name="book" /></span><span class="tx"><b>Download your data</b><small>A copy of everything, in plain files</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <a class="lk-row" href="/privacy/access"><span class="lead"><Icon name="eye" /></span><span class="tx"><b>Who has seen your record</b><small>What staff opened, why and when</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/privacy/details"><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Who can see your details</b><small>Your real name and area, if you shared them</small></span><span class="chev"><Icon name="chevron" /></span></a>
      <a class="lk-row" href="/privacy/receipts"><span class="lead"><Icon name="check" /></span><span class="tx"><b>Your receipts</b><small>Each yes and no you gave us, with the words</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/privacy/research"><span class="lead"><Icon name="book" /></span><span class="tx"><b>Research: your say</b><small>Studies you can join, or leave</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/blocked" data-blocked-link><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Blocked</b><small>Majita you never want to hear from</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      {#if v.leaving}<a class="lk-row" href="/settings/keep-account" data-leaving><span class="lead"><Icon name="flag" /></span><span class="tx"><b>Your account is set to be deleted</b><small>See the day, or keep your account</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      {:else}<button class="lk-row" data-action="deleteData" onclick={v.deleteData}><span class="lead"><Icon name="flag" /></span><span class="tx"><b>Delete your data</b><small>Gone in 30 days, or later if a help request is still open. Help page still works after.</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>{/if}
    </div>
    <p class="lk-note">Every access to your data is logged and you can read that log. The map only ever sees your province.</p>
  </div>
</div>

<style>
  .lk-bar .lk-title { font-size: min(calc(38px * var(--lk-a)), 13vw); overflow-wrap: anywhere; }
  .list { margin-top: 24px; border-block: 1px solid var(--lk-hair); }
  .list .lk-row { padding-inline: var(--lk-m); overflow-wrap: anywhere; }
  .feelings { margin: 24px var(--lk-m) 0; display: flex; flex-direction: column; gap: 10px; }
  .feelings .state { font-size: calc(15px * var(--lk-a)); line-height: 1.45; color: var(--t-text); }
  .feelings .state.off { color: var(--t-muted); }
  .feelings .ver { word-break: break-word; }
  .feelings .lk-btn { margin-top: 2px; }
  .sword { flex: none; min-width: 2.2em; text-align: right; font: 700 calc(11px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.on { background: var(--w-ember); box-shadow: none; }
  .sw.on i { left: 26px; background: var(--w-on-ember); }
</style>
