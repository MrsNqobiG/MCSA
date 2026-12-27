<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ON-03 Getting your phone ready (wording first drafted by Gemini, batch 03; recovered 22 Dec 2026, G34). Reads what the
     service worker has really kept (src/lib/offline-ready.ts). The first-visit banner on Landing is not built. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { checkThisPhone, PARTS, type Ready } from '$lib/offline-ready';

  let ready = $state<Ready | null>(null);
  // G74: the list is there from the start and the words keep their room, so the links below never move under his thumb
  const rows = $derived(PARTS.map((p) => ({ ...p, saved: ready?.parts.find((x) => x.path === p.path)?.saved ?? false })));
  const SAY: Record<Ready['state'], [string, string]> = {
    ready: ["You're ready", 'These open with no signal and no data.'],
    partly: ['Help is saved', 'The rest is saved while MCSA is open with signal. Check again in a moment.'],
    saving: ['Getting your phone ready', 'Still saving. Keep MCSA open for a moment, then check again.'],
    none: ['Not saved yet', 'Nothing is ready for no signal on this phone. Open MCSA with signal, then check again.'],
    unsupported: ["This browser can't save MCSA", 'It keeps nothing for later (private browsing can do this). You need signal to open MCSA here.']
  };

  async function check() {
    ready = null;
    ready = await checkThisPhone();
  }
  onMount(check);
</script>

<svelte:head><title>Ready without signal · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="ready lk-open" data-screen-code="ON-03" data-state={ready?.state ?? 'checking'}>
    <div class="say" role="status" aria-live="polite">
      <h1>{ready ? SAY[ready.state][0] : 'Checking this phone…'}</h1>
      {#if ready}<p class="lede">{SAY[ready.state][1]}</p>{/if}
    </div>
    <ul class="panel" aria-label="Saved on this phone">
      {#each rows as p (p.path)}
        <li data-part={p.path} data-saved={p.saved}><Icon name={p.saved ? 'check' : 'minus'} size={18} /><span>{p.label}</span><b>{ready ? (p.saved ? 'Saved' : 'Not saved') : 'Checking'}</b></li>
      {/each}
    </ul>
    <p class="small">Rooms, messages and bookings always need signal.</p>
    <button type="button" class="lk-btn ghost wide" onclick={check} disabled={ready === null}>Check again</button>
    <a class="lk-btn ghost wide" href="/welcome/customise" data-custom-link>Make it work better for me</a>
    <a class="lk-btn wide" href="/" data-sveltekit-reload>Continue to MCSA</a>
  </main>
</LookPage>

<style>
  .ready { display: flex; flex-direction: column; gap: var(--rel-md); }
  .say { min-height: calc(11.5rem * var(--lk-a)); }
  .panel { list-style: none; margin: 0; padding: 0; border-block: 1px solid var(--lk-hair); }
  li { display: flex; align-items: center; gap: 12px; min-height: 48px; border-top: 1px solid var(--lk-hair); }
  li:first-child { border-top: 0; }
  li span { flex: 1; min-width: 0; }
  .small { color: var(--t-muted); margin: 0; }
</style>
