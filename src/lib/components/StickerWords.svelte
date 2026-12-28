<!-- A6 Sticker picker in a conversation (L1133). Words only until the art exists, so one of each: seven, in reach at once. -->
<script lang="ts">
  import { Sheet } from '$lib/look/kit/index.js';
  import { STICKER_WORDS } from '$lib/sticker-words.js';
  let { open = $bindable(false), handle, onpick }: { open?: boolean; handle: string; onpick: (words: string) => void } = $props();
</script>

<Sheet bind:open title="Answer without words" description="One tap sends it to {handle}.">
  <div class="stk" data-screen-code="A6">
    {#each STICKER_WORDS as w (w)}<button type="button" onclick={() => { open = false; onpick(w); }}>{w}</button>{/each}
  </div>
</Sheet>

<style>
  .stk { display: flex; flex-direction: column; }
  button { min-height: 56px; padding: 8px 4px; border: 0; border-top: 1px solid var(--t-line); background: none; color: var(--t-text); font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); text-align: left; cursor: pointer; }
  button:first-child { border-top: 0; }
</style>
