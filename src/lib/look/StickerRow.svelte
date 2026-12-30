<!-- A6 (F442, F443): the stickers he may use here, as words until the art is drawn. In a private message a press sends one;
     on a post `mine` is the one that is there now, and pressing it again takes it back. -->
<script lang="ts">
  let { words, mine, note, busy, press }: { words: readonly string[]; mine?: string | null; note: string; busy: boolean; press: (word: string) => void } = $props();
</script>

<details>
  <summary>Answer without words</summary>
  <p class="note">{note}</p>
  <p class="row">{#each words as s (s)}<button type="button" class="lk-btn sm" class:ghost={mine !== s} aria-pressed={mine === undefined ? undefined : mine === s} disabled={busy} onclick={() => press(s)}>{s}</button>{/each}</p>
</details>

<style>
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; text-decoration: underline; cursor: pointer; }
  p { margin: 0; }
  .note { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 8px; }
</style>
