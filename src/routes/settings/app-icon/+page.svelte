<!-- ST-24 Choose an app icon (L1120). Real for a man who has not added MCSA to his home screen yet: his phone then adds the name and
     icon he picked. One that is already there may never change, and the page says so. Kept on this phone only. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { iconPicked, pickIcon, type AppIcon } from '$lib/app-icon.js';

  const ICONS: { id: AppIcon; name: string; src: string; tells: string }[] = [
    { id: 'mcsa', name: 'MCSA', src: '/icons/icon.svg', tells: 'The name under it is MCSA.' },
    { id: 'plain', name: 'Notes', src: '/icons/plain.svg', tells: 'Nothing on the home screen says MCSA.' }
  ];
  let kept = $state<AppIcon>('mcsa'), picked = $state<AppIcon>('mcsa'), said = $state(''), failed = $state(''), live = $state(false), added = $state(false);
  onMount(() => { kept = picked = iconPicked(); added = matchMedia('(display-mode: standalone)').matches; live = true; });
  function use() {
    said = failed = '';
    if (pickIcon(picked)) { kept = picked; said = `Saved. When you add the app to your home screen, it will be called ${ICONS.find((i) => i.id === picked)!.name}.`; }
    else failed = "This phone didn't let us save that. Nothing changed.";
  }
</script>

<svelte:head><title>Name and icon · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="ST-24" data-icon={kept}>
    <h1>Name and icon</h1>
    <p class="lede">What someone sees on your home screen. Pick it before you add the app there.</p>
    <fieldset disabled={!live}>
      <legend>Which one?</legend>
      <div class="pair">
        {#each ICONS as i (i.id)}
          <label class:on={picked === i.id}>
            <input type="radio" name="icon" value={i.id} bind:group={picked} aria-label={i.name} aria-describedby="tells-{i.id}" />
            <img src={i.src} alt="" width="72" height="72" />
            <b>{i.name}</b><small id="tells-{i.id}">{i.tells}</small>
          </label>
        {/each}
      </div>
    </fieldset>
    <button type="button" class="lk-btn wide" disabled={!live || picked === kept} onclick={use}>{live && picked === kept ? 'In use' : 'Use this'}</button>
    <p class="said" role="status" aria-live="polite">{said}</p>
    {#if failed}<p class="err" role="alert">{failed}</p>{/if}
    {#if said}<a class="lk-btn ghost wide" href="/welcome/install" data-sveltekit-reload>Add it to my home screen</a>{/if}
    <h2>What it can't do</h2>
    <p>{added ? 'You opened MCSA from your home screen, so it is already there. ' : ''}If it is already on your home screen, its icon may stay as it was. Remove it from there, pick here, then add it again. Removing it can clear what this phone keeps for MCSA, such as your journal and goals, so <a href="/settings/backup">save copies first</a>.</p>
    <p>Inside, it is still MCSA: the pages, the browser's history and the app settings can show the name. We haven't tried this on every phone.</p>
    <p>The choice stays on this phone. Logging out clears it, so pick again before you add the app again.</p>
    <p><a class="back" href="/settings/shared-phone">Back to Shared phone check-up</a></p>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { padding: 0 0 10px; font-weight: 700; }
  .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); gap: 12px; }
  label { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 20px 12px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); text-align: center; cursor: pointer; }
  label.on { box-shadow: inset 0 0 0 2.5px var(--w-ember), var(--lk-lift); }
  input { position: absolute; top: 10px; left: 10px; width: 22px; height: 22px; margin: 0; accent-color: var(--t-text); }
  label:has(:focus-visible) { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  label img { border-radius: 16px; box-shadow: 0 0 0 1px var(--lk-hair); }
  label b { font-size: calc(16px * var(--lk-a)); }
  label small { font-size: calc(13.5px * var(--lk-a)); line-height: 1.4; color: var(--t-muted); }
  h2, p { margin: 0; }
  .said { min-height: 1.4em; font-weight: 700; }
  .err { font-weight: 700; }
</style>
