<!-- N31 "Accessibility and read-aloud" / ON-08 "Make it easier to read and hear" (post-demo workstream 2 item 5). L404.
     Every setting applies at once and is kept on THIS PHONE only (addendum v3.4 D4): nothing here is ever sent.
     Named by what each does (Δ040). The help route stays first (the shell's .help-first comes before this panel);
     nothing on this screen sits between a man and the numbers. Works signed out. Inside the app shell it works with no signal; the /access page itself needs signal
     (with none, the service worker gives the help card). -->
<script>
  import { onMount } from 'svelte';
  import {
    DEFAULTS, PRESETS, TEXT_SIZES, RATES, load, save, applyPreset, applyToDocument, signal,
    pickVoices, voicesOf, speak, speakLines, stopSpeaking, helpLinesScript
  } from './access-prefs.js';
  import { crisisLines } from './generated/crisis-lines';
  import { readTheme, setTheme } from './theme.js';

  /** @type {{ onDone?: () => void, lang?: string, first?: boolean }} */
  let { onDone, lang = 'en', first = false } = $props();

  /** @type {import('./access-prefs.js').AccessPrefs} */
  let prefs = $state({ ...DEFAULTS });
  let said = $state('');
  /** @type {{ name?: string, voiceURI?: string, lang: string, localService?: boolean }[]} */
  let voices = $state([]);
  let speech = $state('unknown'); // 'unknown' | 'none' | 'ready'
  let speaking = $state(false);
  /** @param {string} t  a repeated message is cleared first, so a screen reader says it again */
  function announce(t) { said = ''; queueMicrotask(() => { said = t; }); }

  const sizeWords = ['Normal', 'A bit bigger', 'Bigger', 'Big', 'Very big', 'Biggest (double)'];

  function loadVoices() {
    const synth = globalThis.speechSynthesis;
    if (!synth) { speech = 'none'; return; }
    voices = pickVoices(voicesOf(synth), lang, { userContent: false }); // one row per voice id: pickVoices drops repeats and blanks (G25, L722)
    speech = voices.length ? 'ready' : 'unknown';
  }

  let theme = $state('light'); // R1: light is the default (operator, 11 Nov)
  /** @param {'dark' | 'light'} m */
  function chooseTheme(m) {
    const kept = setTheme(m);
    theme = m;
    announce(`${m === 'light' ? 'Light' : 'Dark'}. ${kept ? 'Saved on this phone.' : "This phone won't keep it after you close the app."}`);
  }

  // F477: what he picked before this code arrived. The page came with nothing chosen, so anything that differs is his; without this the
  // code would put it back as it was, with no word to him. Read now, before the page is taken over.
  /** @type {(readonly [HTMLInputElement, boolean])[]} */
  const early = typeof document === 'undefined' ? [] : [...document.querySelectorAll('.access input')]
    .map((i) => /** @type {HTMLInputElement} */ (i)).filter((i) => i.checked !== i.defaultChecked && (i.checked || i.type === 'checkbox')).map((i) => [i, i.checked]);

  onMount(() => {
    theme = readTheme();
    prefs = load();
    for (const [i, on] of early) { i.checked = on; i.dispatchEvent(new Event('change', { bubbles: true })); }
    /** @type {SpeechSynthesis | undefined} */
    let synth;
    // GC15: his settings are already applied above; nothing the voice engine does may undo that, reading it included
    try {
      synth = globalThis.speechSynthesis;
      loadVoices();
      // Chrome lists its voices only after 'voiceschanged'; until then "no voice" would be untrue
      synth?.addEventListener?.('voiceschanged', loadVoices);
    } catch { speech = 'none'; }
    const t = setTimeout(() => { if (speech === 'unknown') speech = voices.length ? 'ready' : 'none'; }, 2500);
    return () => { clearTimeout(t); try { synth?.removeEventListener?.('voiceschanged', loadVoices); stopSpeaking(); } catch { /* no voice engine to stop */ } };
  });

  /** @param {Partial<import('./access-prefs.js').AccessPrefs>} change @param {string} what */
  function set(change, what) {
    const next = { ...prefs, ...change };
    const kept = save(next);
    prefs = load(); // read back what was really kept (or the sanitized value if storage is blocked)
    if (!kept) prefs = { ...prefs, ...next };
    applyToDocument(prefs);
    dispatchEvent(new Event('mcsa:access'));
    signal(kept ? `${what}. Saved on this phone.` : `${what}. This phone won't keep it after you close the app.`, { ...prefs, vibrate: false }, { show: (t) => announce(t) });
  }

  /** @param {string} id */
  function preset(id) {
    const next = applyPreset(prefs, id);
    set(next, `${PRESETS[/** @type {keyof typeof PRESETS} */ (id)].label} is on`);
  }

  function readHelp() {
    const r = speakLines(helpLinesScript(crisisLines), prefs, { lang, userContent: false });
    speaking = r.ok;
    announce(r.ok ? 'Reading the help numbers aloud.' : r.reason === 'no-voice' ? 'This phone has no voice for this language yet. The numbers are on the help card.' : 'This phone can\'t read aloud. The numbers are on the help card.');
  }

  function tryVoice() {
    const r = speak('This is how I will sound.', prefs, { lang, userContent: false });
    if (!r.ok) announce('This phone has no voice for this language yet.');
  }

  function stop() { stopSpeaking(); speaking = false; announce('Stopped reading.'); }

  function reset() { set({ ...DEFAULTS }, 'Back to how it was'); }
</script>

<div class="panel access" data-host-screen="access">
  <div class="head row">
    <h1>{first ? 'Make it easier to read or hear' : 'Accessibility and read-aloud'}</h1>
    <button type="button" class="done" onclick={() => onDone?.()}>Done</button>
  </div>
  <p class="lede">Each change works straight away. It stays on this phone and is never sent to us.</p>
  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">{said}</div>

  <section id="appearance" aria-labelledby="ax-appearance">
    <h2 id="ax-appearance">Appearance</h2>
    <fieldset>
      <legend>Light or dark</legend>
      <label class="radio"><input type="radio" name="ax-theme" checked={theme === 'light'} onchange={() => chooseTheme('light')} /> Light</label>
      <label class="radio"><input type="radio" name="ax-theme" checked={theme === 'dark'} onchange={() => chooseTheme('dark')} /> Dark</label>
    </fieldset>
    <p class="small">The help and crisis screens stay plain and clear in both.</p>
  </section>

  <section aria-labelledby="ax-presets">
    <h2 id="ax-presets">Quick sets</h2>
    <div class="chips">
      {#each Object.entries(PRESETS) as [id, p] (id)}
        <button type="button" class="chip" onclick={() => preset(id)}>{p.label}</button>
      {/each}
    </div>
  </section>

  <section aria-labelledby="ax-focus">
    <h2 id="ax-focus">One thing at a time</h2>
    <label class="switch-row">
      <span><b>Focus mode</b><small>Hides the extras on a screen so you see the main thing.</small></span>
      <input type="checkbox" role="switch" checked={prefs.focus} onchange={(e) => set({ focus: e.currentTarget.checked }, `Focus mode ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
  </section>

  <section aria-labelledby="ax-read">
    <h2 id="ax-read">Easier reading</h2>
    <fieldset>
      <legend>Text size</legend>
      <div class="sizes">
        {#each TEXT_SIZES as t, i (t)}
          <label class="size" class:on={prefs.textScale === t}>
            <input type="radio" name="ax-size" value={t} checked={prefs.textScale === t} onchange={() => set({ textScale: t }, `Text size: ${sizeWords[i]}`)} />
            <span>{sizeWords[i]}</span>
          </label>
        {/each}
      </div>
    </fieldset>
    <label class="switch-row">
      <span><b>More space between lines and letters</b></span>
      <input type="checkbox" role="switch" checked={prefs.spacing === 'wide'} onchange={(e) => set({ spacing: e.currentTarget.checked ? 'wide' : 'normal' }, `More space ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
    <label class="switch-row">
      <span><b>Shorter lines</b><small>Mostly helps on a big screen.</small></span>
      <input type="checkbox" role="switch" checked={prefs.lines === 'short'} onchange={(e) => set({ lines: e.currentTarget.checked ? 'short' : 'full' }, `Shorter lines ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
    <fieldset>
      <legend>Font</legend>
      <label class="radio"><input type="radio" name="ax-font" checked={prefs.font === 'app'} onchange={() => set({ font: 'app' }, 'Font: the app\'s')} /> The app's font</label>
      <label class="radio"><input type="radio" name="ax-font" checked={prefs.font === 'phone'} onchange={() => set({ font: 'phone' }, 'Font: your phone\'s')} /> Your phone's own font</label>
    </fieldset>
  </section>

  <section aria-labelledby="ax-see">
    <h2 id="ax-see">Seeing clearly</h2>
    <label class="switch-row">
      <span><b>High contrast</b><small>Darker text and lines, in light and dark.</small></span>
      <input type="checkbox" role="switch" checked={prefs.contrast === 'high'} onchange={(e) => set({ contrast: e.currentTarget.checked ? 'high' : 'normal' }, `High contrast ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
  </section>

  <section aria-labelledby="ax-hear">
    <h2 id="ax-hear">Read aloud</h2>
    {#if speech === 'none'}
      <p class="note">This phone has no voice for this language yet, so the app can't read aloud here. The numbers are on the <a href="/help" data-sveltekit-reload>help card</a>.</p>
    {:else}
      <p class="small">Uses your phone's own voice.</p>
      <button type="button" class="primary" onclick={readHelp}>Read the help numbers aloud</button>
      {#if speaking}<button type="button" class="secondary" onclick={stop}>Stop reading</button>{/if}
      {#if voices.length > 1}
        <label class="field">Voice
          <select value={prefs.voice} onchange={(e) => set({ voice: e.currentTarget.value }, 'Voice changed')}>
            <option value="">The phone's usual voice</option>
            {#each voices as v (v.voiceURI)}<option value={v.voiceURI}>{v.name}</option>{/each}
          </select>
        </label>
      {/if}
      <label class="field">Speed
        <select value={String(prefs.rate)} onchange={(e) => set({ rate: Number(e.currentTarget.value) }, 'Speed changed')}>
          {#each RATES as r (r)}<option value={String(r)}>{r === 1 ? 'Normal' : r < 1 ? `Slower (${r}×)` : `Faster (${r}×)`}</option>{/each}
        </select>
      </label>
      <button type="button" class="secondary" onclick={tryVoice}>Try the voice</button>
    {/if}
  </section>

  <section aria-labelledby="ax-calm">
    <h2 id="ax-calm">Calm and steady</h2>
    <label class="switch-row">
      <span><b>Calm screen</b><small>No movement, no sounds, no buzzing.</small></span>
      <input type="checkbox" role="switch" checked={prefs.calm} onchange={(e) => set({ calm: e.currentTarget.checked }, `Calm screen ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
    <label class="switch-row">
      <span><b>No surprise changes</b><small>Nothing moves, refreshes or plays unless you ask.</small></span>
      <input type="checkbox" role="switch" checked={prefs.steady} onchange={(e) => set({ steady: e.currentTarget.checked }, `No surprise changes ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
    <label class="switch-row">
      <span><b>Buzz as well as show</b><small id="ax-buzz-note">{prefs.calm ? 'Off while Calm screen is on.' : 'Alerts always show in words. This adds a short buzz.'}</small></span>
      <input type="checkbox" role="switch" aria-describedby="ax-buzz-note" checked={prefs.vibrate && !prefs.calm} disabled={prefs.calm} onchange={(e) => set({ vibrate: e.currentTarget.checked }, `Buzz ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
  </section>

  <section aria-labelledby="ax-watch">
    <h2 id="ax-watch">Video and sign language</h2>
    <label class="switch-row">
      <span><b>Captions</b><small>On every video.</small></span>
      <input type="checkbox" role="switch" checked={prefs.captions} onchange={(e) => set({ captions: e.currentTarget.checked }, `Captions ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
    <label class="switch-row">
      <span><b>Sign language (SASL) clips</b><small>None are recorded yet. When they are, they show here.</small></span>
      <input type="checkbox" role="switch" checked={prefs.sasl} onchange={(e) => set({ sasl: e.currentTarget.checked }, `Sign language clips ${e.currentTarget.checked ? 'on' : 'off'}`)} />
    </label>
  </section>

  <div class="foot">
    <button type="button" class="secondary" onclick={reset}>Put everything back</button>
    <button type="button" class="primary" onclick={() => onDone?.()}>Done</button>
  </div>
  <p class="visible-said" aria-hidden="true">{said}</p>
</div>

<style>
  .access { display: flex; flex-direction: column; gap: 14px; overflow-y: auto; padding-bottom: 24px; }
  .access .lede, .access .small { margin: 0; color: var(--muted); font-size: calc(14px * var(--access-text, 1)); }
  .access h1 { font-size: calc(24px * var(--access-text, 1)); margin: 0; }
  .access h2 { font-size: calc(15px * var(--access-text, 1)); margin: 0 0 6px; }
  .access section { border-top: 1px solid var(--line); padding-top: 12px; }
  .access .switch-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; font-size: calc(15px * var(--access-text, 1)); }
  .access .switch-row span { display: flex; flex-direction: column; }
  .access small { color: var(--muted); font-size: calc(13px * var(--access-text, 1)); }
  .access input[type='checkbox'] { width: 28px; height: 28px; flex: none; accent-color: var(--ink); }
  .access fieldset { border: 0; padding: 0; margin: 8px 0; }
  .access legend { font-weight: 600; font-size: calc(15px * var(--access-text, 1)); padding: 0 0 6px; }
  .access .sizes, .access .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .access .size, .access .chip { min-height: 44px; display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; border: 1.5px solid var(--line); border-radius: 22px; background: var(--white); color: var(--ink); font: inherit; font-size: calc(14px * var(--access-text, 1)); }
  .access .size.on { border-color: var(--ink); border-width: 3px; font-weight: 700; }
  .access .radio { display: flex; align-items: center; gap: 8px; min-height: 44px; font-size: calc(15px * var(--access-text, 1)); }
  .access .field { display: flex; flex-direction: column; gap: 4px; margin: 8px 0; font-weight: 600; font-size: calc(15px * var(--access-text, 1)); }
  .access select { min-height: 44px; font: inherit; border: 1.5px solid var(--line); border-radius: 10px; background: var(--white); color: var(--ink); padding: 0 8px; }
  .access .note { margin: 0; font-size: calc(14px * var(--access-text, 1)); border: 1px dashed var(--line); border-radius: 10px; padding: 8px 10px; }
  .access .primary, .access .secondary, .access .done { min-height: 48px; padding: 0 16px; border-radius: 14px; font: inherit; font-weight: 700; font-size: calc(15px * var(--access-text, 1)); }
  .access .primary { background: var(--ink); color: var(--white); border: 0; }
  .access .secondary, .access .done { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .access .foot { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; }
  .access .visible-said { margin: 0; min-height: 1.4em; font-size: calc(14px * var(--access-text, 1)); color: var(--ink); }
  .access .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
