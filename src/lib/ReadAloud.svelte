<svelte:options css="injected" />
<!-- G85 (X-17) · the read-aloud control for words the app wrote: read, pause, carry on, stop, speed. The phone's own voice, with the
     voice and speed he picked in Accessibility. One sentence at a time: Android ignores a real pause, so Pause ends the
     sentence and Carry on says it again. Wrap it in {#key} where the words change under it. Nothing is sent.
     `his` (L1130): a man's own words. Only a voice that is on the phone itself may read them, never one that works online.
     `start`: he has asked already, so it reads as it opens. -->
<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { load, save, speak, stopSpeaking, voicesOf, RATES } from '$lib/access-prefs.js';
  let { lines, label, action, his = false, start = false }: { lines: readonly string[]; label: string; action?: string; his?: boolean; start?: boolean } = $props();

  let ready = $state(false); // an early tap would do nothing, so the button waits for the page
  let how = $state<'off' | 'reading' | 'paused'>('off');
  let cannot = $state(false);
  let rate = $state(1);
  let at = 0, run = 0; // the sentence he is in; and which reading this is, as Safari says "end" for a sentence that was cut off

  onMount(() => { voicesOf(globalThis.speechSynthesis); rate = load().rate; ready = true; if (start) void tick().then(() => { main?.focus(); return press(); }); }); // asking once makes the phone load its voices
  onDestroy(stop);

  function say() {
    const mine = ++run;
    if (at >= lines.length) { how = 'off'; return; }
    const r = speak(lines[at], load(), { lang: 'en', userContent: his, onEnd: () => { if (mine === run) { at++; say(); } } });
    how = r.ok ? 'reading' : 'off';
    cannot = !r.ok;
  }
  async function press() {
    if (how === 'reading') { how = 'paused'; hush(); return; }
    if (how === 'off') { at = 0; cannot = false; await voicesIn(); }
    say();
  }
  /** Chrome lists its voices a moment after the page opens. Wait for them, a second at most. */
  function voicesIn() {
    const synth = globalThis.speechSynthesis;
    if (!synth?.addEventListener || voicesOf(synth).length) return;
    const mine = run;
    return new Promise<void>((done) => {
      const end = () => { synth.removeEventListener('voiceschanged', end); clearTimeout(t); if (mine === run) done(); };
      const t = setTimeout(end, 1000);
      synth.addEventListener('voiceschanged', end);
    });
  }
  function hush() { run++; if (typeof window !== 'undefined') stopSpeaking(); }
  function stop() { how = 'off'; hush(); }
  let main = $state<HTMLButtonElement>();
  function speed(to: number) {
    rate = to;
    save({ ...load(), rate: to });
    if (how === 'reading') say();
  }
</script>

<svelte:window onpagehide={stop} />
<div class="aloud">
  <div class="two">
  <button bind:this={main} type="button" class="lk-btn ghost wide" data-action={action} disabled={!ready} onclick={press}>
    <Icon name="volume-2" size={18}/> <span>{how === 'reading' ? 'Pause' : how === 'paused' ? 'Carry on' : label}</span>
  </button>
  {#if how !== 'off'}<button type="button" class="lk-btn ghost wide" onclick={() => { stop(); main?.focus(); }}><Icon name="volume-x" size={18}/> <span>Stop</span></button>{/if}
  </div>
  {#if how !== 'off'}
    <label>Speed
      <select value={String(rate)} onchange={(e) => speed(Number(e.currentTarget.value))}>
        {#each RATES as r (r)}<option value={String(r)}>{r === 1 ? 'Normal' : r < 1 ? `Slower (${r}×)` : `Faster (${r}×)`}</option>{/each}
      </select>
    </label>
  {/if}
  <p role="status" class:shown={cannot}>{!cannot ? '' : his ? 'This phone has no voice of its own to read this. Your words are never sent to one online.' : 'This phone has no voice to read this aloud. The words are on the page.'}</p>
</div>

<style>
  .aloud { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .two { display: flex; flex-wrap: wrap; gap: var(--rel-xs); }
  button { flex: 1 1 120px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  label { text-align: left; }
  select { width: 100%; }
  p { margin: 0; font-size: calc(14px * var(--lk-a)); }
  p:not(.shown) { position: absolute; } /* empty: takes no room, but a screen reader still hears it change */
</style>
