<script lang="ts">
  // One calm tool (Coping Toolkit spec §2, the shared shell). L406. Stop is always visible; the help link comes first.
  // Calm screen, reduced motion or no JavaScript: words and a count, no movement. Nothing ever flashes: the square eases
  // over whole seconds (scripts/audit/no-flash.mjs). Buzz cues are his choice and never under calm screen.
  // Nothing is sent. F16: that he used it, and whether it helped, are kept encrypted on this phone (growth-store.js).
  import { onDestroy, onMount, tick as settle } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import { phaseAt, rounds, cycleSeconds, SAFETY, NOT_HELP, AFTER, COPY } from '$lib/breathing.js';
  import { load as loadPrefs, canVibrate } from '$lib/access-prefs.js';
  import { keepUse } from '$lib/growth-store.js';
  let { data } = $props();
  const tool = $derived(data.tool);

  let ready = $state(false); // F60: until the page's script runs, a tap would do nothing, so the lengths can't be pressed
  onMount(() => { ready = true; });
  let minutes = $state(0);
  let running = $state(false);
  let finished = $state(false);
  let elapsed = $state(0);
  let buzz = $state(false);
  let answered = $state('');
  let startedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastStep = -1;

  const phase = $derived(phaseAt(tool, elapsed, minutes || tool.defaultMinutes));
  const total = $derived(rounds(tool, minutes || tool.defaultMinutes) * cycleSeconds(tool));
  const secondsLeft = $derived(Math.max(0, Math.ceil(total - elapsed / 1000)));

  const fromHeavy = $derived(page.url.searchParams.get('from') === 'heavy');
  let told = $state(''); // what happened to his answer, said only once it has happened
  async function focus(id: string) { await settle(); document.getElementById(id)?.focus(); }
  async function answer(a: string) {
    answered = a; told = '';
    void focus('told');
    if (fromHeavy) { told = AFTER.heavyNote; return; }
    try { await keepUse(tool.id, a === 'skipped' ? undefined : a, Date.now()); told = a === 'skipped' ? AFTER.skippedNote : AFTER.keptNote; } catch { told = AFTER.notKeptNote; }
  }

  function tick() {
    elapsed = Date.now() - startedAt;
    const p = phaseAt(tool, elapsed, minutes);
    if (p.done) { stop(true); void focus('done'); return; }
    if (p.step !== lastStep) {
      lastStep = p.step;
      if (buzz && canVibrate(loadPrefs())) { try { navigator.vibrate?.(60); } catch { /* the words still show */ } }
    }
    timer = setTimeout(tick, 250); // redraws a slow count; nothing on screen changes faster than once a second
  }

  function start(m: number) {
    minutes = m;
    finished = false;
    answered = '';
    running = true;
    lastStep = -1;
    startedAt = Date.now();
    tick();
    void focus('stop');
  }

  function stop(done = false) {
    clearTimeout(timer);
    running = false;
    finished = done;
    if (!done) elapsed = 0;
  }

  onDestroy(() => clearTimeout(timer));
  // L406 review: moving from one tool to another reuses this page; a running session never carries over
  let shownId = '';
  $effect(() => { if (tool.id !== shownId) { shownId = tool.id; stop(false); finished = false; answered = ''; minutes = 0; } });
</script>

<svelte:head><title>{tool.name} · Tools</title></svelte:head>

<HelpLink />
<main class="tool">
  <h1 id="tool-name" tabindex="-1">{tool.name}</h1>
  <p class="need">{tool.need}</p>

  {#if running}
    <div class="stage" aria-live="polite" aria-atomic="true">
      <div class="square" data-step={phase.step} style="--secs: {tool.steps[phase.step].seconds}s" aria-hidden="true"></div>
      <p class="say">{phase.say}</p>
      <p class="count" aria-hidden="true">{phase.left}</p>
    </div>
    <p class="left">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')} {COPY.toGo}</p>
    <button type="button" id="stop" class="stop" onclick={() => { stop(false); void focus('tool-name'); }}>{COPY.stop}</button>
    <p class="safety">{SAFETY}</p>
  {:else if finished}
    <div class="after">
      <p id="done" tabindex="-1" class="done" role="status">{COPY.done}</p>
      {#if !answered}
        <fieldset>
          <legend>{AFTER.question}</legend>
          {#each AFTER.answers as a (a)}<button type="button" class="answer" onclick={() => answer(a)}>{a}</button>{/each}
          <button type="button" class="skip" onclick={() => answer('skipped')}>Skip</button>
        </fieldset>
      {:else}
        <p id="told" tabindex="-1" role="status">{COPY.thanks} {told}</p>
      {/if}
      <p>{COPY.helpNow} <a href="/help" data-sveltekit-reload>{COPY.helpCard}</a>.</p>
      <button type="button" class="primary" onclick={() => start(minutes)}>{COPY.again}</button>
      <a class="back" href="/tools">{COPY.allTools}</a>
    </div>
  {:else}
    <p>{tool.how}</p>
    <p class="safety">{SAFETY}</p>
    <fieldset class="lengths" disabled={!ready}>
      <legend>{COPY.howLong}</legend>
      {#each tool.minutes as m (m)}
        <button type="button" class="primary" onclick={() => start(m)}>{m} minute{m === 1 ? '' : 's'}</button>
      {/each}
    </fieldset>
    {#if tool.minutesNote}<p class="small">{tool.minutesNote}</p>{/if}
    <label class="buzz"><input type="checkbox" bind:checked={buzz} /> {COPY.buzz}</label>
    <details>
      <summary>{COPY.about}</summary>
      <p>Evidence: {tool.evidence.level.toLowerCase()}. {tool.evidence.text}</p>
      <ul>{#each tool.evidence.links as l (l)}<li><a href={l} rel="noopener noreferrer" target="_blank">{l}</a></li>{/each}</ul>
      <p>{NOT_HELP}</p>
    </details>
    <noscript><p>{COPY.noScript} {tool.steps.map((s) => `${s.say} ${s.seconds}`).join(', ')}.</p></noscript>
    <a class="back" href="/tools">{COPY.allTools}</a>
  {/if}
</main>

<style>
  .tool { max-width: 560px; margin: 0 auto; padding: 12px 16px 32px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 26px; margin: 8px 0 0; }
  .need, .small, .left { color: var(--muted); font-size: 15px; margin: 0; }
  .stage { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0; }
  .square { width: 140px; height: 140px; border: 3px solid var(--ink); border-radius: 18px; transform: scale(0.75); transition: transform var(--secs) ease-in-out; }
  .square[data-step='0'], .square[data-step='1'] { transform: scale(1); }
  .say { font-size: 26px; font-weight: 700; margin: 0; }
  .count { font-size: 40px; font-weight: 700; margin: 0; font-variant-numeric: tabular-nums; }
  .safety { font-size: 14px; margin: 0; }
  .stop, .primary, .answer, .skip { min-height: 48px; padding: 0 18px; border-radius: 14px; font: inherit; font-weight: 700; font-size: 16px; }
  .stop, .primary { background: var(--ink); color: var(--white); border: 0; }
  .stop { position: sticky; bottom: 12px; z-index: 1; } /* always in view, at any text size */
  .answer, .skip { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .lengths:disabled .primary { opacity: 0.5; }
  legend { font-weight: 600; padding: 0 0 6px; }
  .buzz { display: flex; align-items: center; gap: 8px; min-height: 48px; }
  .buzz input { width: 24px; height: 24px; accent-color: var(--ink); }
  .back { color: var(--ink); }
  details { border-top: 1px solid var(--line); padding-top: 8px; }
  summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 600; }
  .after { display: flex; flex-direction: column; gap: 10px; }
  @media (prefers-reduced-motion: reduce) { .square { transition: none; transform: none; } }
  :global(html:is([data-access-calm], [data-still], [data-mode='saver'])) .square { transition: none; transform: none; }
</style>
