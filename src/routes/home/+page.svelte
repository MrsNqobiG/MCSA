<script lang="ts">
  // A4 Home feed — M4 milestone. Placeholder shell so the help path is testable
  // "from every screen" before the community build lands. Clearly labelled stub.
</script>

<svelte:head><title>Majita feed</title></svelte:head>

<div class="stub">
  <h1>Majita feed</h1>
  <p>The community feed lands in milestone M4. This screen exists so the crisis path is provable from everywhere first.</p>
  <p class="demo">Demo data — prototype build.</p>
  <a href="/">Back to landing</a>
</div>

<style>
  .stub {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h1 {
    font-size: 24px;
    margin: 0;
  }
  p {
    color: var(--muted);
    margin: 0;
  }
  .demo {
    color: var(--line);
    font-size: 12px;
    border: 1px dashed var(--wash);
    border-radius: 10px;
    padding: 8px 10px;
  }
  a {
    color: var(--ink);
    min-height: 48px;
    display: flex;
    align-items: center;
  }
</style>
