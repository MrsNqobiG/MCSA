<!-- ON-29 Make it work better for me (first drafted by Gemini, batch 03; recovered 23 Dec 2026, G45). Only settings the app
     really uses, each applied at once and kept on this phone (never sent). Gemini's goals, pace and interests are left out:
     nothing reads them, and the health and faith ones would be special information in plain storage. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load, save, applyToDocument, type AccessPrefs } from '$lib/access-prefs.js';
  import { readTheme, setTheme } from '$lib/theme.js';
  import { MODES, type ModeId } from '$lib/phone-mode.js';
  import { look, chooseMode } from '$lib/look/mode.svelte.js';

  type Pick = { label: string; detail?: string; on: () => boolean; set: () => boolean };
  let access = $state<AccessPrefs>(load());
  let theme = $state<'light' | 'dark'>('light');
  let step = $state(0);
  let ready = $state(false);
  let said = $state('');
  let title: HTMLHeadingElement;

  const keepAccess = (change: Partial<AccessPrefs>) => { access = { ...access, ...change }; applyToDocument(access); return save(access); };
  const keepTheme = (t: 'light' | 'dark') => { theme = t; return setTheme(t); };
  const text = (label: string, size: number): Pick => ({ label, on: () => access.textScale === size, set: () => keepAccess({ textScale: size }) });
  const STEPS: { ask: string; picks: Pick[] }[] = [
    { ask: 'How big should the words be?', picks: [text('Normal', 1), text('Bigger', 1.3), text('Biggest', 2)] },
    { ask: 'Should the screen move?', picks: [
      { label: 'Some movement', on: () => !access.calm, set: () => keepAccess({ calm: false }) },
      { label: 'Keep it calm', detail: 'No movement, sounds or vibration.', on: () => access.calm, set: () => keepAccess({ calm: true }) }
    ] },
    { ask: 'Light or dark?', picks: [
      { label: 'Light', on: () => theme === 'light', set: () => keepTheme('light') },
      { label: 'Dark', on: () => theme === 'dark', set: () => keepTheme('dark') }
    ] },
    { ask: 'What suits your phone?', picks: MODES.map((m) => ({ label: m.name, detail: m.gets, on: () => look.mode === m.id, set: () => chooseMode(m.id as ModeId).includes('Saved') })) }
  ];
  const now = $derived(STEPS[step]);
  onMount(() => { access = load(); theme = readTheme(); ready = true; });

  function pick(p: Pick) { said = p.set() ? p.label + '. Saved on this phone.' : p.label + ". This phone won't keep it after you close the app."; }
  async function go(to: number) { step = to; said = ''; await tick(); title.focus(); }
</script>

<svelte:head><title>Make it work better for me · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="custom" data-screen-code="ON-29" data-step={step + 1}>
    <p class="top"><span>Step {step + 1} of {STEPS.length}</span><a class="back" href="/welcome/privacy">Skip</a></p>
    <h1 tabindex="-1" bind:this={title}>{now.ask}</h1>
    <p class="lede">Your choice stays on this phone. You can change it any time in Settings.</p>
    <div class="picks" role="group" aria-label={now.ask}>
      {#each now.picks as p (p.label)}
        <button type="button" aria-pressed={ready && p.on()} disabled={!ready} onclick={() => pick(p)}><b>{p.label}</b>{#if p.detail}<span>{p.detail}</span>{/if}</button>
      {/each}
    </div>
    <p role="status">{said}</p>
    {#if step < STEPS.length - 1}<button type="button" class="lk-btn wide" disabled={!ready} onclick={() => go(step + 1)}>Next</button>
    {:else}<a class="lk-btn wide" href="/welcome/working-towards?from=joining">Done</a>{/if}
    {#if step > 0}<button type="button" class="lk-btn ghost wide" onclick={() => go(step - 1)}>Back</button>{/if}
    <p><a class="back" href="/welcome/access?back=/welcome/customise">More ways to read and hear</a></p>
  </main>
</LookPage>

<style>
  .custom, .picks { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top { display: flex; justify-content: space-between; align-items: center; margin: 0; }
  h1:focus { outline: none; }
  .picks button { min-height: 56px; padding: 12px 16px; display: flex; flex-direction: column; gap: 4px; text-align: left; font: inherit; color: var(--t-text); background: var(--t-surface); border: 0; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--t-line); cursor: pointer; }
  .picks button[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--w-ember); background: var(--t-wash); }
  .picks span { color: var(--t-muted); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
