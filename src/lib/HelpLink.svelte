<script lang="ts">
  import { getContext } from 'svelte';
  import StatusLine from './StatusLine.svelte';
  // X-24 (F257): on a staff page (lib/StaffLayout.svelte) how MCSA is doing comes second, right after help. Nobody else has it.
  const now = getContext<(() => { well: boolean; text: string } | null) | undefined>('staff-status');
  const status = $derived(now?.());
</script>
<!-- Native (non-mock-up) pages carry their own always-on route to the numbers: a plain
     link, server-rendered, works with JS disabled. The mock-up screens use the design's
     own Help tab instead. L77: tabindex="0" — Safari (WebKit) leaves links out of the Tab order by default,
     so a keyboard user there could not reach this link at all (found by the cross-browser scan-steps run). -->
<nav aria-label="Help now"><a class="help-link" href="/help" data-sveltekit-reload tabindex="0">I need help now</a></nav>
{#if status}<StatusLine {status} />{/if}

<style>
  .help-link {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 48px;
    margin: 10px 16px 0;
    border: 1.5px solid var(--ink);
    border-radius: 14px;
    background: var(--white);
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    text-decoration: none;
  }
</style>
