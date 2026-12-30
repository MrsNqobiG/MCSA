<svelte:options css="injected" />
<!-- X-17 (F146): Read aloud, Pause, Carry on, Stop and the speed, for any text we wrote. The voice is the phone's own; where
     it has none, that is said and the words are on the page. The first button stays in its place, so focus is never lost. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { createReader, type ReadNow } from '$lib/read-aloud.js';
  import { RATES } from '$lib/access-prefs.js';

  let { lines, label = 'Read aloud', about = '', small = false }: { lines: string[]; label?: string; about?: string; small?: boolean } = $props();
  let now = $state<ReadNow>({ state: 'idle', rate: 1 });
  let main: HTMLButtonElement | undefined = $state(), more: HTMLElement | undefined = $state();
  let ready = $state(false); // before this code runs a tap would do nothing
  let reader: ReturnType<typeof createReader> | undefined;
  const on = $derived(now.state === 'reading' || now.state === 'paused');
  const word = $derived(now.state === 'reading' ? 'Pause' : now.state === 'paused' ? 'Carry on' : now.state === 'looking' ? 'Finding a voice. Tap to stop' : label);
  const SAID = {
    'no-voice': "This phone has no English voice of its own, so it can't read this aloud. Nothing is sent away to be read. The words are on this page.",
    unsupported: "This phone can't read aloud. The words are on this page.",
    failed: 'The voice stopped. Tap to start again.'
  } as const;

  onMount(() => {
    reader = createReader((n) => {
      const lost = !!more?.contains(document.activeElement) && n.state !== 'reading' && n.state !== 'paused';
      now = n;
      if (lost) void tick().then(() => main?.focus()); // the button he was on has gone
    });
    try { globalThis.speechSynthesis?.getVoices?.(); } catch { /* said when he taps */ } // some browsers need asking twice
    ready = true;
    return () => reader?.stop();
  });
  // another text on the same page (a next lesson): never the old one's words
  const key = $derived(lines.join('\n'));
  let was = '';
  $effect(() => { if (was && was !== key) reader?.stop(); was = key; });
  const press = () => now.state === 'reading' ? reader?.pause() : now.state === 'paused' ? reader?.resume() : now.state === 'looking' ? reader?.stop() : reader?.start([...lines]);
</script>

<!-- F154: some browsers go on reading after the page is gone, so any way out ends it -->
<svelte:window onpagehide={() => reader?.stop()} />
<div class="aloud" data-reading={now.state}>
  <button type="button" class="lk-btn ghost" class:sm={small} class:wide={!small} bind:this={main} disabled={!ready} aria-label={about ? `${word}: ${about}` : undefined} aria-busy={now.state === 'looking'} onclick={press}>
    {word}
  </button>
  {#if on}
    <div class="more" bind:this={more}>
      <button type="button" class="lk-btn ghost sm" onclick={() => reader?.stop()}>Stop reading</button>
      <div class="speed" role="group" aria-label="Speed">
        <button type="button" class="lk-btn ghost sm" aria-label="Slower" aria-disabled={now.rate === RATES[0]} onclick={() => reader?.speed(-1)}>−</button>
        <span class="rate" role="status">Speed {now.rate}×</span>
        <button type="button" class="lk-btn ghost sm" aria-label="Faster" aria-disabled={now.rate === RATES.at(-1)} onclick={() => reader?.speed(1)}>+</button>
      </div>
    </div>
  {/if}
  <p class="said" role="status">{now.state in SAID ? SAID[now.state as keyof typeof SAID] : ''}</p>
</div>

<style>
  .aloud { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .aloud > .wide { align-self: stretch; }
  .more { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .more .lk-btn { flex: 0 0 auto; width: auto; min-width: 48px; min-height: 48px; }
  .speed { display: flex; align-items: center; gap: 8px; }
  .rate { min-width: 6em; text-align: center; font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .said { margin: 0; font-size: calc(14px * var(--lk-a)); }
  .said:empty { display: none; }
</style>
