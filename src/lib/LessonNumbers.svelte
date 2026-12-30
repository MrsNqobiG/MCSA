<!-- F263: before a yes, a person looks at every number men would see. The numbers to call for help are only on the help page. -->
<script lang="ts">
  let { numbers }: { numbers: string[] } = $props();
</script>

{#if numbers.length}
  <fieldset class="numbers"><legend>Numbers in this lesson</legend>
    <p>{numbers.join('; ')}</p>
    <label class="tick"><input type="checkbox" name="numbers" value="yes" /> None of these is a number to call for help.</label>
    <p>Needed for a yes. If one is, send the lesson back. Numbers written as words are not found, so read for those too.</p></fieldset>
{/if}

<style>
  .numbers { border: 0; padding: 0; margin: 0; overflow-wrap: anywhere; }
  legend { font-weight: 700; padding: 0; }
  :global(.plain-page .numbers .tick) { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  :global(.plain-page .numbers .tick input) { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
