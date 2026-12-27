<!-- U12 (operator 8 Dec: "plain explainer with an expansion option in a button leading to the full notice"): "What each one
     means" opens, on this screen, each switch in its own words with its state, and a button that shows the full notice
     exactly as A2 shows it (lead, sections, footer). No new claim; the three labels are COPY-UNREVIEWED, LAWYER-UNSIGNED.
     R10: A2b Your data, your call in the approved look. CLASS A: consent wording unchanged (every literal and binding kept;
     "Turning everything off never closes the help pathway." verbatim). Switches stay real switches. Guarded by
     tests/unit/consent-words.test.ts. Look only. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  // U4 (audit 6 Dec): one outline icon per purpose, in the design's order (app, crisis, research, messages), never a bare letter
  const ICONS = /** @type {const} */ (['house', 'buoy', 'chart', 'mail']);
  import copyOverrides from '../../../config/copy-overrides.v0.json';
  let { v } = $props();
  const C = copyOverrides.additions;
  let explain = $state(false);
  let notice = $state(false);
  /** @type {HTMLElement | undefined} */
  let explainHead = $state();
  async function openExplain() {
    explain = !explain;
    if (explain) { await Promise.resolve(); explainHead?.focus(); }
  }
</script>

<div class="lk" data-screen-label="A2b Your data, your call">
  <div class="lk-scroll" tabindex="0">
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Your data. Your call.</div><p class="lk-sub">You said yes to the basics. These four are extra, and each one is yours to switch.</p></div>
    <div class="lk-card lk-rows first">
      {#each v.consents as c, i}
        <button class="lk-row" data-action="c.toggle" onclick={c.toggle} role="switch" aria-checked={c.knobLeft === '23px'}>
          <span class="lead" aria-hidden="true"><Icon name={ICONS[i] ?? 'info'} /></span>
          <span class="tx"><b>{c.title}</b><small>{c.sub}</small></span>
          <!-- U4: the state in a word too (WCAG 1.4.1); hidden from the screen reader, which hears the switch's own state -->
          <span class="state" data-state-word aria-hidden="true">{c.knobLeft === '23px' ? 'On' : 'Off'}</span>
          <span class="sw" class:on={c.knobLeft === '23px'} aria-hidden="true"><i></i></span>
        </button>
      {/each}
    </div>
    <p class="note">Turning everything off never closes the help pathway.</p>
    <p class="note2"><button class="link" data-action="consentExplain" aria-expanded={explain} aria-controls="a2b-explain" onclick={openExplain}>What each one means</button></p>
    <section class="explain" id="a2b-explain" hidden={!explain} aria-labelledby="a2b-explain-h">
      <h2 id="a2b-explain-h" tabindex="-1" bind:this={explainHead}>What each one means</h2>
      <p class="lk-sub">{C.consentExplainIntro.value}</p>
      <dl>
        {#each v.consents as c}
          <div class="item"><dt>{c.title} <span class="now">{c.knobLeft === '23px' ? 'On' : 'Off'}</span></dt><dd>{c.sub}</dd></div>
        {/each}
      </dl>
      <button class="lk-btn ghost wide" data-action="consentNotice" aria-expanded={notice} aria-controls="a2b-notice" onclick={() => (notice = !notice)}>{notice ? C.consentNoticeHide.value : C.consentNoticeShow.value}</button>
      <div class="notice" id="a2b-notice" hidden={!notice}>
        <p>{v.popiaLead}</p>
        {#each v.popiaSections ?? [] as ps}<h3>{ps.title}</h3><p>{ps.body}</p>{/each}
        <p>{v.popiaFooter}</p>
      </div>
    </section>
    <div class="foota"><button class="lk-btn wide" data-action="goAvatar" onclick={v.goAvatar}>Sharp. Let's set you up</button></div>
  </div>
</div>

<style>
  .head { padding: 52px 20px 18px; }
  .first { margin: 0 16px; }
  .lead { width: 28px; flex: none; display: grid; place-items: center; color: var(--w-ember-text); }
  .state { flex: none; min-width: 2.2em; text-align: right; font: 700 calc(11px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.on { background: var(--w-ember); box-shadow: none; }
  .sw.on i { left: 26px; background: var(--w-on-ember); }
  .note { padding: 16px 20px 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.5; }
  .note2 { padding: 4px 20px 0; }
  .link { display: inline-flex; align-items: center; min-height: 48px; padding: 0; border: 0; text-align: left; background: none; color: var(--t-accent); font-family: inherit; font-size: calc(14px * var(--lk-a)); line-height: 1.5; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .explain { margin: 16px 16px 0; padding: 18px; border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: var(--rel-xs); }
  .explain[hidden], .notice[hidden] { display: none; }
  .explain h2 { font-size: calc(18px * var(--lk-a)); }
  dl { display: flex; flex-direction: column; gap: 12px; margin: 6px 0 10px; }
  dt { font-weight: 700; font-size: calc(15.5px * var(--lk-a)); }
  dd { margin: 2px 0 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .now { margin-left: 6px; font: 700 calc(11px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); }
  .notice { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; font-size: calc(14.5px * var(--lk-a)); line-height: 1.55; }
  .notice h3 { font-weight: 700; font-size: calc(15px * var(--lk-a)); margin-top: 8px; }
  .foota { padding: 20px 20px 0; }
</style>
