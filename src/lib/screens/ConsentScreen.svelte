<!-- R10: A2b Your data, your call in the approved look. CLASS A: consent wording unchanged (every literal and binding kept;
     "Turning everything off never closes the help pathway." verbatim). Switches stay real switches. Guarded by
     tests/unit/consent-words.test.ts. Look only. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  // U4 (audit 6 Dec): one outline icon per purpose, in the design's order (app, crisis, research, messages), never a bare letter
  const ICONS = /** @type {const} */ (['house', 'buoy', 'chart', 'mail']);
  let { v } = $props();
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
    <p class="note">Turning everything off never closes the help pathway. <a href="#">What each one means</a></p>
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
  .note a { color: var(--t-accent); font-weight: 600; }
  .foota { padding: 20px 20px 0; }
</style>
