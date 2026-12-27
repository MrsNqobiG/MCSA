<!-- F82: under the numbers and the request line on A8: who the request went as (N20), when the server last said where it is
     (N21), the page to write a message himself (N23, HP-04), and, straight after the heaviest face, the heavy-day part
     (MJ-03 = HP-13). The help screen is plain already (the phone's own fonts); no picture. Words: config/copy-overrides.v0.json, unsigned. -->
<script>
  let { v } = $props();
  const h = $derived(v.helpMore);
</script>

{#if h}
  <div class="more" data-host="help-more">
    {#if h.sentAs}
      <p>{h.sentAs.line}</p>
      <button type="button" data-action="notHim" onclick={v.notHim}>{h.sentAs.label}</button>
    {/if}
    {#if h.again}
      {#if h.looked}<p>{h.looked}</p>{/if}
      <button type="button" data-action="lookAgain" onclick={v.lookAgain}>{h.again}</button>
    {/if}
    {#if h.heavy}
      <div class="more" data-host="heavy-card">
        <a href="/tools/box?from=heavy">{h.heavy.breathe}</a>
        {#if h.heavy.told}<p role="status">{h.heavy.told}</p>{/if}
        <button type="button" data-action="heavyTalk" onclick={v.heavyTalk}>{h.heavy.talk}</button>
        <button type="button" data-action="heavyNotNow" onclick={v.heavyNotNow}>{h.heavy.notNow}</button>
      </div>
    {/if}
    <a href="/help/write" data-sveltekit-reload>{h.write}</a>
  </div>
{/if}

<style>
  .more { display: flex; flex-direction: column; gap: 10px; padding-bottom: 14px; font-size: calc(16px * var(--access-text, 1)); line-height: 1.45; }
  .more .more { padding-bottom: 0; }
  p { margin: 0; }
  a, button { min-height: 48px; display: flex; align-items: center; padding: 10px 16px; border: 1.5px solid var(--t-text); border-radius: 12px; background: var(--t-surface); color: var(--t-text); font: inherit; font-weight: 600; text-align: left; text-decoration: none; cursor: pointer; }
</style>
