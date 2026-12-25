<!-- L150 "Describe your avatar": replaces the builder. Moved out of MockupApp in F44, words and look unchanged, so Home does not carry it.
     Before <Phone> in the document, so it comes first in reading and tab order. What he types stays on this phone. -->
<script>
  import Icon from './look/Icon.svelte';
  /** @type {{ describe: { text: string, result: { matched: boolean, picks: { n: number, src: string, alt: string }[] } | null, choice: number | null }, skip: () => void, choose: () => void }} */
  let { describe, skip, choose } = $props();
  let failed = $state('');
  async function find(/** @type {SubmitEvent} */ e) {
    e.preventDefault();
    failed = '';
    const m = await import('./avatar-match.js').catch(() => null);
    if (!m) { failed = "Couldn't look just now. Your words are still here. Try again when you have signal."; return; }
    describe.result = m.matchAvatars(describe.text);
    describe.choice = describe.result.picks[0].n;
  }
</script>

<div class="panel describe lk" data-host-screen="describe">
  <div class="head row">
    <h1>Describe your avatar</h1>
    <button type="button" class="skip" data-action="goHome" onclick={skip}>Skip</button>
  </div>
  <form onsubmit={find}>
    <label for="describe-text">What does he look like?</label>
    <textarea id="describe-text" rows="3" maxlength="300" bind:value={describe.text} placeholder="Dreads and a beard, or grey hair and glasses"></textarea>
    <button type="submit" class="primary">Find my avatar</button>
    <p class="failed" role="status">{failed}</p>
  </form>
  <p class="note"><span class="note-i" aria-hidden="true"><Icon name="info" size={18} /></span><span>Demo: these are pre-made pictures, not made for you yet. What you type stays on this phone.</span></p>
  {#if describe.result}
    <fieldset>
      <legend>{describe.result.matched ? 'Closest to what you said' : 'Nothing matched those words. Pick one anyway, or try other words.'}</legend>
      <div class="choices">
        {#each describe.result.picks as p (p.n)}
          <label class="choice" class:on={describe.choice === p.n}>
            <input type="radio" name="avatar" value={p.n} bind:group={describe.choice} aria-label={p.alt} />
            <img src={p.src} alt="" width="84" height="84" />
          </label>
        {/each}
      </div>
    </fieldset>
    <div class="foot"><button type="button" class="primary" onclick={choose}>That's me</button></div>
  {/if}
</div>

<style>
  .panel { position: absolute; inset: 0; z-index: 2; color: var(--ink); display: flex; flex-direction: column; padding: 66px 22px 44px; overflow-y: auto; }
  .row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; min-width: 48px; border: 0; background: transparent; font: inherit; font-weight: 600; cursor: pointer; }
  .foot { margin-top: auto; }
  .failed { margin: 0; font-size: calc(15px * var(--lk-a)); }
  .failed:empty { display: none; }
  .describe form { display: flex; flex-direction: column; gap: 10px; }
  .describe textarea { width: 100%; padding: 12px; font: inherit; font-size: 16px; border-radius: 12px; border: 2px solid var(--line); background: var(--wash); color: var(--ink); resize: vertical; box-sizing: border-box; }
  /* U5: the demo line is information, not a warning: a quiet line with an info mark, no dashed box (words unchanged) */
  .describe .note { margin: 0; display: flex; gap: 10px; align-items: flex-start; font-size: calc(14px * var(--lk-a)); line-height: 1.5; color: var(--t-muted); }
  .describe .note-i { flex: none; margin-top: 2px; color: var(--w-ember-text); }
  .describe .head h1 { font: 500 calc(38px * var(--lk-a)) / 1 var(--lk-display); letter-spacing: -0.01em; font-synthesis: none; }
  .describe label[for] { font: 600 calc(13.5px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; color: var(--t-text); }
  .describe textarea { padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-text); font-size: calc(16px * var(--lk-a)); }
  .describe textarea:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 1px; }
  .describe legend { padding: 0 0 10px; font: 600 calc(15px * var(--lk-a)) / 1.4 "DM Sans", system-ui, sans-serif; color: var(--t-text); } /* a sentence when nothing matched: never all-caps */
  .choice.on { border-color: var(--w-ember); }
  .describe .skip { color: var(--t-muted); }
  .describe { gap: calc(24px * var(--lk-a)); padding-top: 66px; background: var(--t-page); } /* the page tone every look screen uses */
  .describe .head { margin-bottom: 4px; }
  .describe form { gap: 12px; }
  .describe textarea { min-height: 96px; }
  /* the look's primary button (as .lk-page .primary in look.css), for this panel's two buttons */
  .describe .primary { min-height: 54px; width: 100%; display: flex; align-items: center; justify-content: center; border: 0; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(12.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; }
  .describe .primary:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .describe fieldset { border: 0; padding: 0; margin: 0; }
  .choices { display: flex; gap: 12px; justify-content: space-between; }
  .choice { position: relative; display: block; border-radius: 50%; padding: 4px; border: 3px solid transparent; cursor: pointer; }
  .choice.on { border-color: var(--accent); }
  .choice input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .choice:focus-within { outline: 3px solid var(--ink); outline-offset: 2px; }
  .choice img { display: block; width: 84px; height: 84px; border-radius: 50%; }
</style>
