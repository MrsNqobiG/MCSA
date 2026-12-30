<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const say = (n: number | null) => (n === null ? 'Not shown' : `About ${n}`), t = $derived(data.t);
</script>

<!-- RS-05 Consent tiers overview (F371). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
{#snippet row(key: string, label: string, n: number | null)}<div data-figure={key}><dt>{label}</dt><dd>{say(n)}</dd></div>{/snippet}
<svelte:head><title>Who said yes to research</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="RS-05">
  <h1>Who said yes to research</h1>
  <p>Totals only. Nobody here can see which men they are, or which study a man left.</p>
  {#if !t}<p class="box" role="alert">The totals could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if !t.ever}<p class="box">Fewer than 10 men have answered, so no number can be shown yet.</p>{/if}
    <h2>The switch in Privacy</h2><p>What he reads beside it: "{data.words}" It is not a yes to any study.</p>
    <dl>{@render row('a', 'On now', t.a)}{@render row('a-stopped', 'Were on, turned it off', t.aStopped)}</dl>
    <h2>Studies</h2><p>Each study asks by itself. A yes to one never opens another.</p>
    <dl>{@render row('b', 'In a study with questions over some time', t.b)}{@render row('c', 'Said yes to an interview or a group talk', t.c)}{@render row('bc-stopped', 'Left a study', t.bcStopped)}</dl>
    <p>Under 10 is not shown, and it can be none. The rest is to the nearest 5.</p>
    <p>When a man leaves a study, the link between him and his research number is destroyed at that moment. There is nothing for you to do.</p>
  {/if}
  <a class="back" href="/admin/studies">Studies</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  dl { margin: 0; } dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  dt { min-width: 0; overflow-wrap: anywhere; } dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
</style>
