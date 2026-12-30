<!-- R6: S1 Settings in the approved look, with the one thing it lacked: the phone-mode switch (operator 19 Oct: "his
     choice, with the trade-off shown on every switch. F44: the switch happens on the sheet that says it, ST-01. Help always works, in every mode."). Today's list, words, order,
     links and handlers are kept as they were. Each mode shows its trade-off in full, never cut off (7 Nov). Switching
     says what happened, in words, and is announced; it never asks him to confirm. G122
     (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { MODES } from '$lib/phone-mode.js';
  import { look, mixed, parts } from '$lib/look/mode.svelte.js';

  import { sound, setSound } from '$lib/look/sound.svelte.js';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  let { v } = $props();
  let said = $state('');
  const ICON = { best: 'spark', offline: 'cloud', saver: 'battery' };
  /** @param {'best' | 'offline' | 'saver'} id */
  function pick(id) { said = ''; sheet = import('$lib/look/ModeSheet.svelte'); to = look.mode !== id || mixed() ? id : null; }
  /** @type {import('$lib/phone-mode.js').ModeId | null} */
  let to = $state(null);
  let sheet = $state.raw(/** @type {Promise<typeof import('$lib/look/ModeSheet.svelte')> | null} */ (null)); // asked for at each tap, so "Try again" can work
  /** @param {string} words @param {boolean} [moved] */
  function done(words, moved = false) {
    const id = words ? look.mode : to;
    to = null; said = words;
    if (!moved) setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector(`[data-mode-pick="${id}"]`))?.focus()); // the button he pressed is gone
  }
  function flipSound() { const on = !sound.on; const kept = setSound(on); said = `Sounds ${on ? 'on' : 'off'}. ${kept ? 'Saved on this phone.' : "This phone won't keep it after you close the app."}`; }
  /** J1: only plain same-site paths become links, whatever arrives */
  const doors = $derived((v.doors ?? []).filter((/** @type {{ href: string }} */ d) => /^\/[a-z][a-z/-]*$/.test(String(d?.href ?? ''))));
</script>

<div class="lk lk-open" data-screen-label="S1 Settings" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Settings</div></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-sec"><h2 id="phone-mode">Phone mode</h2></div>
    <div class="modes" role="radiogroup" aria-labelledby="phone-mode">
      {#each MODES as m}
        <button class="mode" role="radio" aria-checked={look.mode === m.id && !mixed()} data-mode-pick={m.id} onclick={() => pick(m.id)}>
          <span class="th">{#if m.id === 'best'}<Photo slot="mode-best" w={56} h={56} />{/if}<span class="lk-on-photo"><Icon name={ICON[m.id]} /></span></span>
          <span class="what"><b>{m.name}</b><span class="gets">{m.gets}</span></span>
          <span class="radio" aria-hidden="true"></span>
          <span class="trade"><strong>Trade-off:</strong> {m.tradeOff}</span>
          {#if m.coming}<span class="coming">{m.coming}</span>{/if}
        </button>
      {/each}
    </div>
    {#if to}{#await sheet then M}{#if M}<M.default {to} {done} />{/if}{:catch}<p class="said" role="alert">That didn't load, so nothing changed. Try again, or <a href="/settings/phone-mode" data-sveltekit-reload>open Phone mode</a>.</p>{/await}{/if}
    <a class="finetune" href="/settings/phone-mode/mix"><b>Fine-tune my mode</b><small>{mixed() ? 'Your mix is on' : 'Pictures, motion, sound and saving'}</small></a>
    <p class="promise"><Icon name="buoy" />Help always works, in every mode.</p>
    {#if parts().sound}
      <!-- U7: opt-in sounds, Best experience only, off by default, kept on this phone. Never on help or crisis. -->
      <button class="sounds" role="switch" aria-checked={sound.on} data-sound-switch aria-labelledby="sounds-name" aria-describedby="sounds-what" onclick={flipSound}>
        <span class="lead"><Icon name="spark" /></span>
        <span class="tx"><b id="sounds-name">{C.soundsName.value}</b><small id="sounds-what">{C.soundsWhat.value}</small></span>
        <span class="sw" aria-hidden="true"><span class="knob"></span></span>
      </button>
    {/if}
    <p class="said" role="status" aria-live="polite">{#if said}<span class="tick"><Icon name="check" size={16} /></span>{said}{/if}</p>

    <div class="lk-rows list">
      <div class="lk-row soon" data-soon="account"><span class="lead"><Icon name="user" /></span><span class="tx"><b>Account</b><small>Handle, avatar, grootman</small></span><span class="soon-tag">Coming soon</span></div>
      <button class="lk-row" data-action="goPrivacy" onclick={v.goPrivacy}><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Privacy &amp; data</b><small>Your data. Your call.</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <a class="lk-row" href="/settings/messages"><span class="lead"><Icon name="user" /></span><span class="tx"><b>Messages &amp; privacy</b><small>Read receipts, counts, muted and blocked</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/notifications" data-notifications-link><span class="lead"><Icon name="bell" /></span><span class="tx"><b>Notifications</b><small>Which rooms can reach you</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/welcome/ready" data-ready-link><span class="lead"><Icon name="cloud" /></span><span class="tx"><b>Ready without signal</b><small>What is saved on this phone</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/shared-phone" data-shared-link><span class="lead"><Icon name="users" /></span><span class="tx"><b>Shared phone check-up</b><small>If someone else uses this phone</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/waiting"><span class="lead"><Icon name="cloud" /></span><span class="tx"><b>Not sent yet</b><small>What still waits on this phone</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/devices"><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Where you are signed in</b><small>Sign out a phone you lost</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/passphrase"><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Passphrase and codes</b><small>Change it, or get five new codes</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <button class="lk-row" data-action="goHelp" form="help-now" onclick={v.goHelp}><span class="lead"><Icon name="buoy" /></span><span class="tx"><b>Help &amp; safety</b><small>Crisis numbers, guidelines</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
    </div>
    <!-- J1: the pages this account can open, listed by the server (/api/me doors). Links only: each page checks the
         session and role itself. Only same-site paths are ever rendered as links. Absent when signed out. -->
    {#if doors.length}
      <div class="lk-sec"><h2 id="your-places">Your places</h2></div>
      <nav class="lk-rows list" aria-labelledby="your-places">
        {#each doors as d}
          <a class="lk-row" href={d.href} data-door={d.href} data-sveltekit-reload><span class="tx"><b>{d.title}</b><small>{d.what}</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
        {/each}
      </nav>
    {/if}
    <div class="lk-rows list">
      <a class="lk-row" href="/access" data-access-link="settings"><span class="lead"><Icon name="access" /></span><span class="tx"><b>Accessibility and read-aloud</b><small>Text size, contrast, calm screen, read aloud</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <div class="lk-row wrap"><span class="lead"><Icon name="globe" /></span><span class="tx"><b>Language</b><small>Help page always shows all three</small></span>
        <div class="lk-seg langs">{#each v.langs as l}<button data-action="l.pick" onclick={l.pick} aria-pressed={l.bg === 'var(--t-text)'}>{l.short}</button>{/each}</div></div>
      <a class="lk-row" href="/access#appearance" data-access-link="appearance"><span class="lead"><Icon name="sun" /></span><span class="tx"><b>Appearance</b><small>Dark or light: your choice</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/area" data-area-link><span class="lead"><Icon name="map" /></span><span class="tx"><b>Your area</b><small>Your province, for events near you</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/sponsor-code" data-sponsor-link><span class="lead"><Icon name="badge" /></span><span class="tx"><b>Sponsor code</b><small>A code from your employer or sponsor</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/settings/dead-zone" data-deadzone-link><span class="lead"><Icon name="cloud" /></span><span class="tx"><b>Dead-zone forecast</b><small>When your signal usually drops</small></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
    </div>
    <div class="lk-rows list">
      <div class="lk-row"><span class="lead"><Icon name="info" /></span><span class="tx"><b>About</b><small>Version 1.0.0 · Men's Conference SA</small></span></div>
    </div>
    <div class="out"><button class="lk-btn ghost" data-action="logOut" onclick={v.logOut}><Icon name="logout" size={18} />Log out</button></div>
  </div>
</div>

<style>
  .modes { display: grid; margin: 0 var(--lk-m); }
  .mode { display: grid; grid-template-columns: auto 1fr auto; gap: 2px var(--rel-md); align-items: start; padding: 18px 12px; border: 0; border-top: 1px solid var(--lk-hair); background: transparent; color: var(--t-text); text-align: left; }
  .mode[aria-checked="true"] { box-shadow: inset 0 0 0 2px var(--w-ember); border-radius: var(--lk-radius-btn); }
  .th { position: relative; width: 52px; height: 52px; flex: none; display: grid; place-items: center; overflow: hidden; border-radius: var(--lk-radius-card); color: var(--w-ember-text); } /* a photograph in Best; otherwise the bare icon (7 Nov: no tinted blobs behind icons) */
  .th :global(.lk-photo) { border-radius: var(--lk-radius-card); }
  .th :global(.lk-photo ~ .lk-on-photo) { color: var(--z-paper); }
  .mode:last-child { border-bottom: 1px solid var(--lk-hair); }
  .what { min-width: 0; }
  .what b { display: block; font: 500 calc(28px * var(--lk-a)) / 1.05 var(--lk-display); overflow-wrap: anywhere; }
  .gets { display: block; margin-top: 2px; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .radio { width: 24px; height: 24px; margin-top: 2px; display: grid; place-items: center; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--t-line); }
  .mode[aria-checked="true"] .radio { box-shadow: inset 0 0 0 2px var(--w-ember); }
  .mode[aria-checked="true"] .radio::after { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--w-ember); }
  .trade { grid-column: 2 / 4; margin-top: 8px; color: var(--t-muted); font-size: calc(13px * var(--lk-a)); line-height: 1.45; }
  .trade strong { color: var(--t-text); font-weight: 600; }
  /* operator, 11 Nov: planned behaviour is shown, but marked, never presented as working */
  .coming { grid-column: 2 / 4; margin-top: 6px; color: var(--t-muted); font-size: calc(12.5px * var(--lk-a)); line-height: 1.45; font-style: italic; }
  .promise { display: flex; align-items: center; gap: var(--rel-sm); margin: 20px var(--lk-m) 0; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-text); color: var(--t-surface); font: 600 calc(15px * var(--lk-a)) / 1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .said { display: flex; align-items: flex-start; gap: var(--rel-xs); min-height: 1px; margin: 10px var(--lk-m) 0; color: var(--t-text); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .said:empty { margin: 0; }
  .tick { width: 22px; height: 22px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--t-text); color: var(--t-surface); }
  .lk-bar .lk-title { font-size: min(calc(38px * var(--lk-a)), 13vw); overflow-wrap: anywhere; }
  .list { margin-top: 24px; border-block: 1px solid var(--lk-hair); }
  .list .lk-row { padding-inline: var(--lk-m); overflow-wrap: anywhere; }
  .lk-sec { padding-inline: var(--lk-m); }
  .lk-sec h2 { font-size: calc(30px * var(--lk-a)); overflow-wrap: anywhere; }
  .finetune { min-height: 48px; box-sizing: border-box; padding: 14px 0; margin-inline: var(--lk-m); border-block: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 2px; color: var(--t-text); text-decoration: none; }
  .finetune small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .wrap { flex-wrap: wrap; }
  .langs { flex-basis: 100%; padding-left: calc(22px + var(--rel-md)); }
  /* operator, 11 Nov: what is not built is shown, marked, never presented as working. Not a control: nothing to tap. */
  .soon-tag { flex: none; padding: 2px 8px; border: 1px dashed var(--t-line); border-radius: var(--lk-radius-card); color: var(--t-muted); font-size: calc(12px * var(--lk-a)); white-space: nowrap; }
  .sounds { display: flex; align-items: center; gap: var(--rel-md); width: calc(100% - 2 * var(--lk-m)); min-height: 64px; margin: 12px var(--lk-m) 0; padding: 12px 0; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); text-align: left; }
  .sounds .lead { color: var(--w-ember-text); display: grid; place-items: center; }
  .sounds .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .sounds b { font-weight: 600; font-size: calc(16px * var(--lk-a)); }
  .sounds small { color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .sw { position: relative; width: 48px; height: 28px; flex: none; border-radius: 14px; box-shadow: inset 0 0 0 2px var(--t-line); }
  .knob { position: absolute; top: 5px; left: 5px; width: 18px; height: 18px; border-radius: 50%; background: var(--t-line); }
  .sounds[aria-checked="true"] .sw { background: var(--w-ember); box-shadow: none; }
  .sounds[aria-checked="true"] .knob { left: 25px; background: var(--w-on-ember); }
  @media (prefers-reduced-motion: no-preference) { html:not([data-mode]):not([data-access-calm]) .knob { transition: left 300ms var(--lk-spring), background-color 0.2s; } }
  .out { display: flex; justify-content: center; margin-top: 20px; }
</style>
