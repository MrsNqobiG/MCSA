<!-- R10: A2b Your data, your call in the approved look. CLASS A: consent wording unchanged (every literal and binding kept;
     "Turning everything off never closes the help pathway." verbatim). Switches stay real switches. Guarded by
     tests/unit/consent-words.test.ts. Look only. -->
<script>
  import '$lib/look/look.css';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A2b Your data, your call">
  <div class="lk-scroll" tabindex="0">
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Your data. Your call.</div><p class="lk-sub">You said yes to the basics. These four are extra, and each one is yours to switch.</p></div>
    <div class="lk-card lk-rows first">
      {#each v.consents as c}
        <button class="lk-row" data-action="c.toggle" onclick={c.toggle} role="switch" aria-checked={c.knobLeft === '23px'}>
          <span class="glyph" aria-hidden="true">{c.glyph}</span>
          <span class="tx"><b>{c.title}</b><small>{c.sub}</small></span>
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
  .glyph { width: 28px; flex: none; display: grid; place-items: center; font-size: calc(20px * var(--lk-a)); }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.on { background: var(--w-ember); box-shadow: none; }
  .sw.on i { left: 26px; background: var(--w-on-ember); }
  .note { padding: 16px 20px 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.5; }
  .note a { color: var(--t-accent); font-weight: 600; }
  .foota { padding: 20px 20px 0; }
</style>
