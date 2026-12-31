<svelte:options css="injected" />
<script>
  // N3 Your spare keys (F115): Copy all and Read them aloud, under the codes. Only a voice that lives on this phone is
  // used, so the codes are never sent away to be spoken. The voice stops when he stops it and when this goes away.
  // F154: a copy stays on the phone for whoever holds it next, so he is told, and can clear it from here.
  import { onDestroy, tick } from 'svelte';
  import { asText, spokenLines } from './spare-keys.js';

  /** @type {{ codes: readonly string[] }} */
  let { codes } = $props();
  let said = $state('');
  let copied = $state(false);
  let reading = $state(false), wait = 0;
  /** @type {null | typeof import('./access-prefs.js')} */
  let voice = null;

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(asText(codes));
      copied = true;
      said = 'Copied. Paste them somewhere only you can open, then clear the copy: until then anybody using this phone can paste them.';
    } catch {
      said = "This phone wouldn't copy them. Write them down or take a screenshot.";
    }
  }

  async function clear() {
    try {
      await navigator.clipboard.writeText(' '); // a space: some phones ignore an empty copy
      copied = false;
      said = "The copy is cleared. Some phones also keep a list of what you copied: clear that in your keyboard's clipboard.";
    } catch { said = "This phone wouldn't clear it. Copy any other word instead, so the codes are not the last thing copied."; }
    await tick(); document.getElementById('keys-said')?.focus(); // the button he pressed may be gone
  }

  async function read() {
    if (reading) { voice?.stopSpeaking(); reading = false; return; }
    try { voice ??= await import('./access-prefs.js'); } catch { said = "This phone can't read aloud right now."; return; }
    const v = voice, go = () => v.speakLines(spokenLines(codes), v.load(), { lang: 'en', userContent: true, onEnd: () => { reading = false; } });
    let r = go();
    if (r.reason === 'no-voice') { // F156: the phone may not have listed its voices yet; the same button stops the wait
      const mine = ++wait; reading = true; said = '';
      const here = await v.voicesKnown();
      if (!reading || mine !== wait) return;
      if (!here) { reading = false; return; }
      r = go();
    }
    reading = r.ok;
    said = r.ok ? '' : r.reason === 'no-voice'
      ? "This phone has no voice of its own for English, so it can't read them aloud. We don't send your codes away to be read."
      : "This phone can't read aloud.";
  }

  onDestroy(() => { if (reading) voice?.stopSpeaking(); reading = false; });
</script>

<div class="keys-tools">
  <div class="row">
    <button type="button" data-action="n3.copy" onclick={copy}>Copy all</button>
    {#if copied}<button type="button" data-action="n3.clear" onclick={clear}>Clear the copy</button>{/if}
    <button type="button" data-action="n3.read" aria-pressed={reading} onclick={read}>{reading ? 'Stop reading' : 'Read them aloud'}</button>
  </div>
  <p class="hint">Reading aloud says every code out loud. Use it where nobody else can hear.</p>
  <p id="keys-said" class="said" role="status" tabindex="-1" data-keys-said>{said}</p>
</div>

<style>
  .keys-tools { display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  button {
    flex: 1 1 8rem;
    min-height: 48px;
    padding: 8px 12px;
    border: 1.5px solid var(--ink);
    border-radius: 14px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  button[aria-pressed='true'] { background: var(--ink); color: var(--white); }
  .hint, .said { margin: 0; font-size: 14px; color: var(--ink); overflow-wrap: anywhere; }
  .said:empty { display: none; }
</style>
