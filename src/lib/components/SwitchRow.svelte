<!-- One on/off row that moves only once the server has saved it (G36, L1116). The whole row is the target; a word says On or Off. -->
<script lang="ts">
  let { id, label, detail = '', on, saving, locked, flip }: { id: string; label: string; detail?: string; on: boolean; saving: boolean; locked: boolean; flip: () => void } = $props();
</script>

<button type="button" class="row" role="switch" aria-checked={on} aria-disabled={locked} aria-label={label} aria-describedby={detail ? `sw-${id}` : undefined} data-room={id} onclick={flip}>
  <span class="tx"><b>{label}</b>{#if detail}<small id="sw-{id}">{detail}</small>{/if}</span><span class="word" aria-hidden="true">{saving ? 'Saving…' : on ? 'On' : 'Off'}</span>
  <span class="sw" class:on aria-hidden="true"><i></i></span>
</button>

<style>
  .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 10px 0; border: 0; border-top: 1px solid var(--lk-hair); background: none; color: var(--t-text); font: inherit; text-align: left; cursor: pointer; }
  .tx { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  small { display: block; font-size: .875em; line-height: 1.4; color: var(--t-muted); }
  .sw { flex: none; width: 44px; height: 26px; padding: 2px; border: 1.5px solid var(--t-text); border-radius: 13px; box-sizing: border-box; }
  .sw i { display: block; width: 19px; height: 19px; border-radius: 50%; background: var(--t-text); }
  .sw.on { background: var(--t-text); }
  .sw.on i { margin-left: auto; background: var(--t-surface); }
</style>
