<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- F44 (ST-02) Fine-tune my mode. Each switch applies at once and says what it costs. Celebrations are not a switch: there are none to
     turn off yet. Nothing here can touch the help card, a request for a person, a block or a report. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MODES, type Parts } from '$lib/phone-mode.js';
  import { look, mixed, parts, chooseMode, saved } from '$lib/look/mode.svelte.js';
  import { choosePart } from '$lib/look/mix.js';
  import { sound, setSound } from '$lib/look/sound.svelte.js';
  import { saveAhead } from '$lib/save-ahead';

  const ROWS: { part: keyof Parts; name: string; on: string; off: string }[] = [
    { part: 'pictures', name: 'Pictures', on: 'Photos show. Each downloads once and uses data.', off: 'No photos: less data, plainer screens.' },
    { part: 'motion', name: 'Movement', on: 'Screens move gently. Uses a little battery.', off: 'Screens stay still.' },
    { part: 'sound', name: 'Sounds', on: 'A soft tone when something you sent is saved. Never on help screens.', off: 'Silent.' },
    { part: 'ahead', name: 'Save the calm tools ahead', on: 'Every tool opens with no signal, however you open it. Uses a little data after each update.', off: 'Tools open from the tools list. One you reload, or open by its own address, may need signal.' },
    { part: 'live', name: 'Send posts the moment signal is back', on: 'A post written with no signal goes by itself while MCSA is open.', off: 'It may wait until you next open MCSA. Blocks, reports and asking for a person never wait.' }
  ];
  const base = $derived(MODES.find((m) => m.id === look.mode)?.name ?? '');
  const on = (p: keyof Parts) => (p === 'sound' ? parts().sound && sound.on : parts()[p]);
  let said = $state('');
  async function flip(r: (typeof ROWS)[number]) {
    const to = !on(r.part);
    const ok = r.part !== 'sound' || setSound(to);
    // "sound" as a part of the mode only says whether a tone may play: Best allows it, and his own switch turns it on
    const words = r.part !== 'sound' || to || look.mix.sound ? choosePart(r.part, to) : '';
    said = `${r.name} ${to ? 'on' : 'off'}. ${ok ? words || saved(true) : saved(false)}`;
    if (r.part !== 'ahead' || !to) return;
    const k = await saveAhead();
    if (parts().ahead) said = k === null ? "On, but this browser can't save them now. It tries again when you next open MCSA." : k.kept === k.of ? `Save ahead on. All ${k.of} tools are on this phone.` : `Save ahead on. ${k.kept} of ${k.of} tools are on this phone. The rest come when there is signal.`;
  }
</script>

<svelte:head><title>Fine-tune my mode · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="mix lk-open" data-screen-code="ST-02">
    <h1>Fine-tune my mode</h1>
    <p data-now>{mixed() ? `Your mix, built on ${base}.` : `Now: ${base}, as it comes.`}</p>
    <ul>
      {#each ROWS as r (r.part)}
        <li><button type="button" role="switch" aria-checked={on(r.part)} aria-labelledby="{r.part}-n" aria-describedby="{r.part}-w" data-part={r.part} onclick={() => void flip(r)}>
          <span class="tx"><b id="{r.part}-n">{r.name}</b><small id="{r.part}-w">{on(r.part) ? r.on : r.off}</small></span>
          <span class="state" aria-hidden="true">{on(r.part) ? 'On' : 'Off'}</span>
        </button></li>
      {/each}
    </ul>
    <p class="said" role="status">{said}</p>
    <button type="button" class="lk-btn wide ghost" aria-disabled={!mixed()} onclick={() => { if (mixed()) said = chooseMode(look.mode); }}>Reset to {base}</button>
    <p>Help always works, in every mode.</p>
    <p><a class="back" href="/settings/phone-mode">Back to Phone mode</a></p>
  </main>
</LookPage>

<style>
  .mix { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0; }
  li button { width: 100%; min-height: 64px; padding: 14px 0; display: flex; align-items: center; justify-content: space-between; gap: 14px; border: 0; border-top: 1px solid var(--lk-hair); background: none; color: var(--t-text); font: inherit; text-align: left; cursor: pointer; }
  .tx { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  small { font-size: calc(14px * var(--lk-a)); line-height: 1.4; color: var(--t-muted); }
  .state { flex: none; min-width: 44px; padding: 6px 8px; border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); text-align: center; font-weight: 700; box-sizing: border-box; }
  button[aria-checked='true'] .state { background: var(--t-text); color: var(--t-surface); }
  .said { min-height: 1.4em; font-weight: 700; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; font-weight: 700; }
</style>
