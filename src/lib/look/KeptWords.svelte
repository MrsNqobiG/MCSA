<!-- F124 (X-02): put next to a box that sends. What he writes is kept on his phone (box-drafts.js) a moment after he stops
     typing and when he leaves; on the next visit it is put back and he is told. The page calls sent() once the server has
     his words, so they are never offered again. `data-kept` says whether the box and the phone agree (tests read it).
     F141: nothing is shown or kept until his-phone.js says he is the man here. `carried` names what he was brought here
     with (a milestone's words): his own unfinished words are then not joined to it; they stay kept for his next visit. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { loadBox, keepBox } from '$lib/box-drafts.js';
  import { hisPhone } from '$lib/his-phone.js';
  import { newClientRef } from '$lib/client-ref.js';

  let { box, value = $bindable(''), max = 4000, carried = '' }: { box: string; value?: string; max?: number; carried?: string } = $props();
  let ready = $state(false);
  let agree = $state<'kept' | 'waiting'>('waiting');
  let said = $state('');
  let his = false;           // he is the man on this phone, as far as anybody can say
  let onPhone = '';          // what the phone holds for this box, as far as this page knows
  let tried: { key: string; ref: string } | null = null; // the last time these words went, and the reference they had
  let gone: string | null = null; // the words the server has: never written down again
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function keepNow() {
    clearTimeout(timer);
    if (!ready) return;
    const now = value;
    if (now === gone || now === onPhone) { agree = 'kept'; return; }
    onPhone = now;
    await keepBox(box, now, his, tried).catch(() => {}); // storage refused: the box still has his words
    if (onPhone === value || value === gone) agree = 'kept';
  }
  /** One reference for exactly this content, kept with his words before they go: sent again after a lost answer, also from a
   *  later visit, they land once. Changed words are a new send. A slow phone never holds up what he sends. */
  export async function refFor(...content: unknown[]): Promise<string | undefined> {
    const key = JSON.stringify(content);
    if (tried?.key !== key) { const ref = newClientRef(); tried = ref ? { key, ref } : null; }
    const ref = tried?.ref;
    if (ready && ref) { clearTimeout(timer); onPhone = value; await Promise.race([keepBox(box, value, his, tried).catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]); }
    return ref;
  }
  /** The server has these words: forget them here. */
  export async function sent() {
    clearTimeout(timer);
    gone = value; onPhone = ''; tried = null;
    if (ready) await keepBox(box, null, his).catch(() => {});
    agree = 'kept';
  }
  $effect(() => { void value; if (!ready) return; if (value !== gone) gone = null; agree = 'waiting'; clearTimeout(timer); timer = setTimeout(keepNow, 300); });
  onMount(() => {
    let left = false;
    void (async () => {
      const here = await hisPhone();
      const d = await loadBox(box, here).catch(() => null);
      if (left) return;
      if (d && carried && d.text !== carried) { said = 'Your other unfinished win is still on this phone. Open Post a win again to see it.'; return; } // never `ready`: his own words are not written over
      his = here;
      if (d) {
        onPhone = d.text; tried ??= d.tried;
        value = (value && value !== d.text ? `${d.text}\n${value}` : d.text).slice(0, max); // what he typed while it opened goes after it
        said = 'Your unfinished words were still on this phone.';
      }
      ready = true;
    })();
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); };
    document.addEventListener('visibilitychange', away);
    // leaving: keep what is there. An empty box on the way out is the page clearing itself for the next post, not him.
    return () => { left = true; document.removeEventListener('visibilitychange', away); if (value.trim()) void keepNow(); else clearTimeout(timer); };
  });
</script>

<p class="kept-words" role="status" data-kept={agree}>{said}</p>

<style>
  .kept-words { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .kept-words:empty { display: none; }
</style>
