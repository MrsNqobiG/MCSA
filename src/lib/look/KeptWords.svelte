<!-- F124 (X-02): put next to a box that sends. What he writes is kept on his phone (box-drafts.js) a moment after he stops
     typing and when he leaves; on the next visit it is put back and he is told. The page calls sent() once the server has
     his words, so they are never offered again. `data-kept` says whether the box and the phone agree (tests read it). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { loadBox, keepBox } from '$lib/box-drafts.js';

  let { box, value = $bindable(''), max = 4000 }: { box: string; value?: string; max?: number } = $props();
  let ready = $state(false);
  let agree = $state<'kept' | 'waiting'>('waiting');
  let said = $state('');
  let onPhone = '';          // what the phone holds for this box, as far as this page knows
  let gone: string | null = null; // the words the server has: never written down again
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function keepNow() {
    clearTimeout(timer);
    if (!ready) return;
    const his = value;
    if (his === gone || his === onPhone) { agree = 'kept'; return; }
    onPhone = his;
    await keepBox(box, his).catch(() => {}); // storage refused: the box still has his words
    if (onPhone === value || value === gone) agree = 'kept';
  }
  /** The server has these words: forget them here. */
  export async function sent() {
    clearTimeout(timer);
    gone = value; onPhone = '';
    await keepBox(box, null).catch(() => {});
    agree = 'kept';
  }
  $effect(() => { void value; if (!ready) return; if (value !== gone) gone = null; agree = 'waiting'; clearTimeout(timer); timer = setTimeout(keepNow, 300); });
  onMount(() => {
    void (async () => {
      const d = await loadBox(box).catch(() => null);
      if (d) {
        onPhone = d;
        value = (value ? `${d}\n${value}` : d).slice(0, max); // what he typed while it opened goes after it
        said = 'Your unfinished words were still on this phone.';
      }
      ready = true;
    })();
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); };
    document.addEventListener('visibilitychange', away);
    // leaving: keep what is there. An empty box on the way out is the page clearing itself for the next post, not him.
    return () => { document.removeEventListener('visibilitychange', away); if (value.trim()) void keepNow(); else clearTimeout(timer); };
  });
</script>

<p class="kept-words" role="status" data-kept={agree}>{said}</p>

<style>
  .kept-words { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .kept-words:empty { display: none; }
</style>
