<!-- N83 Storage cleared by the phone (Gemini batch 20, reviewed 19 Dec 2026). Says plainly what may be lost: what lived
     only on this phone cannot come back. F24: the bar that
     notices the clearing leads here, and the page says whether the help numbers are saved again. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { checkThisPhone } from '$lib/offline-ready';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { SYSTEM_RESILIENCE } from '$lib/system-resilience.js';

  const copy = SYSTEM_RESILIENCE.n83;
  let help = $state<'looking' | 'saved' | 'not_saved'>('looking');
  onMount(() => {
    let left = 15, t = 0;
    const look = async () => {
      const { state } = await checkThisPhone();
      if (state === 'ready' || state === 'partly') help = 'saved';
      else if (state === 'unsupported' || --left <= 0) help = 'not_saved';
      else t = window.setTimeout(look, 1000);
    };
    void look();
    return () => clearTimeout(t);
  });
</script>

<svelte:head><title>Saved files cleared · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="cleared" data-screen-code="N83">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <section class="panel" aria-labelledby="n83-gone">
      <h2 id="n83-gone">{copy.goneTitle}</h2>
      <ul>
        {#each copy.gone as line (line)}<li>{line}</li>{/each}
      </ul>
    </section>
    <p role="status" data-help={help}>{help === 'saved' ? copy.savedAgain : help === 'looking' ? copy.looking : copy.saveAgain}</p>
    <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
    <div class="acts">
      <a class="lk-btn ghost wide" href="/journal">Open my journal</a>
      <a class="lk-btn ghost wide" href="/">Back to the start</a>
    </div>
  </main>
</LookPage>

<style>
  .cleared { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  h2 { margin: 0 0 8px; font: 700 calc(16px * var(--lk-a)) / 1.3 var(--lk-label); }
  ul { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
