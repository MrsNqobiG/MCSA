<script lang="ts">
  // X-24 (F220) the staff status line: one sentence that leads to /staff/status.
  let { status }: { status: { well: boolean; text: string } } = $props();
</script>

<p class="status-line" data-well={status.well}>{status.text} <a href="/staff/status">See how MCSA is doing</a></p>

<style>
  .status-line { margin: 0; padding: 4px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  .status-line[data-well='false'] { font-weight: 600; }
  a { display: inline-flex; align-items: center; min-height: 48px; color: inherit; }
</style>
