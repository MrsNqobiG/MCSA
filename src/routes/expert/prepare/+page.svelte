<!-- PR-25 Before the session. Layout B, Step by step, picked by the operator on 24 Dec from three variations (G61). One check at a
     time, and Start is reached only through all four. Nothing is kept: the clinical record has no place for it yet. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  onMount(() => { ready = true; });
  const STEPS = [
    { name: 'He agrees', ask: 'Does he agree to this session?', why: 'Tell him who you are, what is kept, and that he can stop at any time.', label: '', tick: 'He agrees' },
    { name: 'Who he is', ask: 'Do you know who he is?', why: 'Check in full at the first session. After that, a quick confirm is enough.', label: '', tick: 'I checked who he is' },
    { name: 'Where he is today', ask: 'Where is he today?', why: 'Ask at every session, so help can reach him if needed.', label: 'Town or area', tick: '' },
    { name: 'Emergency plan', ask: "What happens if he's in danger?", why: 'Agree who you would call and what he would do.', label: 'What you agreed', tick: '' }
  ];
  let at = $state(0);
  let ticked = $state([false, false, false, false]);
  let words = $state(['', '', '', '']);
  let heading = $state<HTMLElement>();
  const step = $derived(STEPS[at]);
  const answered = $derived(at < 4 && (step.tick ? ticked[at] : words[at].trim() !== ''));
  function go(to: number) { at = to; void tick().then(() => heading?.focus()); }
</script>

<svelte:head><title>Before you start · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="PR-25">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Before you start</h1>
    <p class="lede">Four checks before every session. This is a demo with no real man, so don't type anything real. Nothing is recorded.</p>
    <ol class="panel" aria-label="The four checks">
      {#each STEPS as s, i (s.name)}<li class:now={i === at} aria-current={i === at ? 'step' : undefined}><b aria-hidden="true">{i < at ? '✓' : i + 1}</b>{s.name}{#if i < at}<span class="small">done</span>{/if}</li>{/each}
    </ol>
    <section class="panel" aria-labelledby="pr25-h">
      <h2 id="pr25-h" tabindex="-1" bind:this={heading}>{at < 4 ? step.ask : 'All four checks are done'}</h2>
      {#if at < 4}
        <p>{step.why}</p>
        {#if step.tick}<label class="tick"><input type="checkbox" bind:checked={ticked[at]} /> <span>{step.tick}</span></label>
        {:else}<label>{step.label}<input type="text" maxlength="160" autocomplete="off" bind:value={words[at]} /></label>{/if}
        <button type="button" class="lk-btn wide" class:off={!answered} disabled={!ready || !answered} onclick={() => go(at + 1)}>Next</button>
      {:else}
        <p role="status">This is a demo, so no session has started and nothing was recorded. When it's real, "Start" appears here.</p>
      {/if}
      {#if at > 0}<button type="button" class="lk-btn ghost wide" onclick={() => go(at - 1)}>Go back a step</button>{/if}
    </section>
    <p class="small">A clinician still has to sign these words and the order of the checks.</p>
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h2, .panel p, ul, ol { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  ol { list-style: none; gap: 6px; }
  li { min-height: 40px; display: flex; align-items: center; gap: 12px; color: var(--t-muted); }
  .now { color: var(--t-text); font-weight: 700; }
  b { width: 28px; height: 28px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--t-wash); color: var(--t-text); font-size: 13px; }
  .now b { background: var(--w-ember); color: var(--w-on-ember); }
  .tick { min-height: 48px; display: flex; align-items: center; gap: 12px; }
  .tick input { width: 22px; height: 22px; flex: none; accent-color: var(--w-ember); }
  .off { opacity: 0.5; } /* G78: only while something is not filled in; a button that waits for the page is never faded */
</style>
