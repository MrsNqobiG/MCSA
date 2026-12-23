<!-- ST-02 Fine-tune my mode (first drafted by Gemini, batch 09; recovered 23 Dec 2026, G45). Gemini's switches saved a key
     nothing reads. These are the app's own: photos (phone mode), sounds (sound.svelte.js) and calm (access-prefs.js). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toggle } from '$lib/look/kit/index.js';
  import { MODES } from '$lib/phone-mode.js';
  import { look, chooseMode } from '$lib/look/mode.svelte.js';
  import { sound, setSound } from '$lib/look/sound.svelte.js';
  import { load, save, applyToDocument } from '$lib/access-prefs.js';

  let calm = $state(false);
  let ready = $state(false);
  let said = $state('');
  const mode = $derived(MODES.find((m) => m.id === look.mode)!);
  const mixed = $derived(sound.on || calm);
  onMount(() => { calm = load().calm; ready = true; });

  const tell = (what: string, kept: boolean) => { said = what + (kept ? ' Saved on this phone.' : " This phone won't keep it after you close the app."); };
  function setCalm(on: boolean) { const next = { ...load(), calm: on }; calm = on; applyToDocument(next); return save(next); }
  function reset() { const a = setSound(false), b = setCalm(false); tell('Back to ' + mode.name + '.', a && b); }
</script>

<svelte:head><title>Fine-tune my mode · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="fine" data-screen-code="ST-02" data-mix={ready && mixed ? 'custom' : 'mode'}>
    <h1>Fine-tune my mode</h1>
    <p class="lede">{ready && mixed ? 'Your mix, on top of ' : 'You are on '}<strong>{mode.name}</strong>. {mode.tradeOff}</p>
    <div class="switches">
      <Toggle label="Photos" detail="Off uses less data. Turning them on puts you in Best experience." disabled={!ready} bind:checked={() => look.mode === 'best', (on) => { said = chooseMode(on ? 'best' : 'offline'); }} />
      <Toggle label="Sounds" detail="A soft tone when a reaction or message is saved. Only plays in Best experience, with Calm screen off." disabled={!ready} bind:checked={() => sound.on, (on) => tell(on ? 'Sounds on.' : 'Sounds off.', setSound(on))} />
      <Toggle label="Calm screen" detail="No movement, sounds or vibration." disabled={!ready} bind:checked={() => calm, (on) => tell(on ? 'Calm screen on.' : 'Calm screen off.', setCalm(on))} />
    </div>
    <p role="status">{said}</p>
    {#if ready && mixed}<button type="button" class="lk-btn ghost wide" onclick={reset}>Reset to {mode.name}</button>{/if}
    <section aria-labelledby="st02-always"><h2 id="st02-always">Always on</h2><p>Nothing here can turn off the help numbers.</p></section>
    <section aria-labelledby="st02-later" data-not-built><h2 id="st02-later">Not built yet</h2><p>Choosing how much to save ahead, and when the app catches up.</p></section>
    <p><a class="back" href="/settings/phone-mode">Back to Phone mode</a></p>
  </main>
</LookPage>

<style>
  .fine, .switches { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  section p { margin: 6px 0 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
