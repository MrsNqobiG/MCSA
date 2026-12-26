<!-- A0 Landing: the website's logo moment (operator, 25 Dec 2026: docs/design/fire-2026-12-25), in the light colours unless he
     picked dark. Today's words and handlers (v) are all here. The first screenful holds the name and the three things he may
     need first, with the languages showing at its foot; the rest is under them. "I need help now" and the 18+ line are there from the first moment; the
     other two buttons arrive with the full name (at once when nothing may move). No script is needed for any of that. -->
<script>
  import '$lib/look/look.css';
  import NameReveal from '$lib/look/NameReveal.svelte';
  let { v } = $props();
</script>

<div class="lk landing" data-screen-label="A0 Landing" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="first">
      <NameReveal />
      <div class="acts">
        <!-- F22, ON-27: the 18+ step is this one tap, on the landing itself, before any content -->
        <p class="age" id="age">MCSA is for men 18 and over.</p>
        <button class="lk-btn wide late" data-action="goRole" onclick={v.goRole} aria-describedby="age">I'm 18 or older. {v.t.enter}</button>
        <button class="help" data-action="goHelp" form="help-now" onclick={v.goHelp}>{v.t.need}</button>
        <a class="help late second" href="/access" data-access-link="chip"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle class="dot" cx="12" cy="7" r="1.3"/><path d="M7 10.2l5 1.1 5-1.1M12 11.3v3l-2.4 4M12 14.3l2.4 4"/></svg>Make it easier to read or hear</a>
      </div>
    </div>
    <div class="rest">
      <div class="lk-seg langs" role="group" aria-label="Language">{#each v.langs as l}<button data-action="l.pick" onclick={l.pick} aria-pressed={l.bg === 'var(--t-text)'}>{l.label}</button>{/each}</div>
      <div class="hl" role="heading" aria-level="1">{v.t.headline}</div>
      <p class="tag">{v.t.tag}</p>
      <a class="ease" href="/welcome/under-18">I'm under 18</a>
      <a class="ease" href="/welcome/about">What is MCSA?</a>
      <a class="ease" href="/welcome/someone-else">I'm here for someone else</a>
      <p class="oneTap">Help is always one tap away — no account needed.</p>
      <p class="oneTap" role="status" data-saving></p>
    </div>
  </div>
</div>

<style>
  .landing .lk-scroll { padding-bottom: calc(40px * var(--lk-a)); }
  /* the first screenful, less a row, so the languages show at its foot */
  .first { min-height: calc(100% - 66px); display: flex; flex-direction: column; }
  .langs { justify-content: center; margin: 0 0 14px; }
  .langs button { font-family: 'DM Sans', system-ui, sans-serif; letter-spacing: 0; font-weight: 600; font-size: calc(13px * var(--lk-a)); padding: 0 14px; }
  .acts { display: flex; flex-direction: column; gap: 12px; padding: 4px 20px 16px; }
  .age { margin: 0; text-align: center; color: var(--t-text); }
  .late { padding-block: 8px; }
  .help { min-height: 52px; padding: 8px 12px; display: flex; align-items: center; justify-content: center; gap: 10px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); box-shadow: inset 0 0 0 1.5px var(--lk-hair); font: 700 calc(12px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.13em; text-transform: uppercase; text-align: center; text-wrap: balance; text-decoration: none; }
  .help svg { flex: none; width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .help .dot { fill: currentColor; stroke: none; }
  .rest { display: flex; flex-direction: column; gap: 6px; padding: 4px 20px 0; text-align: center; }
  .hl { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); color: var(--t-text); letter-spacing: -0.01em; text-wrap: balance; }
  .tag { margin: 6px 0 10px; font: 400 calc(20px * var(--lk-a)) / 1.2 var(--lk-hand); color: var(--w-ember-text); }
  .ease { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; color: var(--t-accent); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .oneTap { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); line-height: 1.45; }
  @media (prefers-reduced-motion: no-preference) {
    :global(html:not([data-mode="saver"], [data-still], [data-access-calm], [data-hi])) .late { animation: arrive 0.6s 3.1s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
    :global(html:not([data-mode="saver"], [data-still], [data-access-calm], [data-hi])) .second { animation-delay: 3.22s; }
  }
  /* not there to a tap or a key until it can be seen */
  @keyframes arrive { from { opacity: 0; visibility: hidden; transform: translateY(14px); } }
</style>
