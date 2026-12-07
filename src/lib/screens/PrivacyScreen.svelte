<!-- R10: S2 Privacy centre in the approved look. Today's words and handlers (v): the four consent switches (still real
     switches, announced as switches), Download your data, Blocked (no handler in the design — kept handler-less), Delete
     your data, and the logging line. Words unchanged (consent/privacy surface). -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="S2 Privacy centre">
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Your data. Your call.</div><p class="lk-sub">Same four switches as day one.</p></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-card lk-rows first">
      {#each v.consents as c}
        <button class="lk-row" data-action="c.toggle" onclick={c.toggle} role="switch" aria-checked={c.knobLeft === '23px'}>
          <span class="tx"><b>{c.title}</b><small>{c.sub}</small></span>
          <span class="sw" class:on={c.knobLeft === '23px'} aria-hidden="true"><i></i></span>
        </button>
      {/each}
    </div>
    <div class="lk-card lk-rows">
      <button class="lk-row" data-action="downloadData" onclick={v.downloadData}><span class="lead"><Icon name="book" /></span><span class="tx"><b>Download your data</b><small>A copy of everything, in plain files</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <button class="lk-row"><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Blocked</b><small>Majita you never want to hear from</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <button class="lk-row" data-action="deleteData" onclick={v.deleteData}><span class="lead"><Icon name="flag" /></span><span class="tx"><b>Delete your data</b><small>{v.privacyDeleteSub ?? 'Gone in 30 days. Help page still works after.'}</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
    </div>
    <p class="lk-note">Every access to your data is logged and you can read that log. The map only ever sees your province.</p>
  </div>
</div>

<style>
  .first { margin-top: 16px; }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.on { background: var(--w-ember); box-shadow: none; }
  .sw.on i { left: 26px; background: var(--w-on-ember); }
</style>
