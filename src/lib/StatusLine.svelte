<script lang="ts">
  // X-24 (F220, F257) the staff status line: one sentence that leads to /staff/status.
  let { status }: { status: { well: boolean; text: string } } = $props();
</script>

<aside class="mcsa-doing" aria-label="How MCSA is doing" data-well={status.well}><p>{status.text} <a href="/staff/status">See how MCSA is doing</a></p></aside>

<style>
  .mcsa-doing { margin: 4px 16px 0; padding: 4px 0; border-bottom: 1px solid var(--line); color: var(--t-text, var(--ink)); font-size: 15px; overflow-wrap: anywhere; }
  p { margin: 0; }
  .mcsa-doing[data-well='false'] { font-weight: 600; }
  a { display: inline-flex; align-items: center; min-height: 48px; color: inherit; }
</style>
