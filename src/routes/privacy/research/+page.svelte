<!-- ST-10 Research: your say (F270). Plain words: it is about his data. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const inIt = $derived((data.list ?? []).filter((s) => s.said === 'yes' || s.sessions.some((x) => x.said === 'yes'))), open = $derived((data.list ?? []).filter((s) => !s.closed && !inIt.includes(s)));
  let busy = $state(false);
  const DID: Record<string, string> = { on: 'The research switch is on.', off: 'The research switch is off. Nothing new of yours is counted for research.', yes: 'You are in. Your receipt is on the page of the study.', no: 'Thank you. We don’t ask you about this one again.', left: 'You have left. The link between you and the study is destroyed.' };
</script>

<svelte:head><title>Research: your say · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="res" data-screen-code="ST-10" data-state={!data.signedIn ? 'signed_out' : data.list ? 'ok' : 'down'}>
    <h1>Research: your say</h1>
    <p class="lede">Research is never needed to use MCSA or to get help. Joining earns you nothing here, and saying no costs you nothing.</p>
    {#if data.did && DID[data.did]}<p class="said" role="status">{DID[data.did]}</p>{/if}
    <section aria-labelledby="a-h"><h2 id="a-h">Group totals</h2>
      <p>Numbers about groups of men, never about one man. A number under 10 is hidden.</p>
      {#if data.totals}
        <p id="a-w">What the switch covers: <strong>{data.totals.wording}</strong></p>
        {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
        <form method="POST" action="?/totals" use:enhance={() => { busy = true; return async ({ update }) => { await update(); busy = false; }; }}>
          <input type="hidden" name="version" value={data.totals.version} /><p data-switch={data.totals.on ? 'on' : 'off'}>It is <strong>{data.totals.on ? 'on' : 'off'}</strong>.</p>
          <button class="lk-btn wide ghost" name="say" value={data.totals.on ? 'off' : 'on'} aria-describedby="a-w" disabled={busy}>{data.totals.on ? 'Switch it off' : 'Switch it on'}</button></form>
      {:else if data.signedIn}<p role="alert">The switch could not be read just now. It is also in your privacy centre.</p><a class="back" href="/?screen=privacy" data-sveltekit-reload>Open the privacy centre</a>
      {:else}<p>Sign in to see your own switch.</p>{/if}</section>
    {#if !data.signedIn}<section aria-labelledby="s-h"><h2 id="s-h">Studies</h2><p>Sign in to see studies. Help never needs an account.</p><a class="lk-btn wide" href="/signin?next=%2Fprivacy%2Fresearch">Sign in</a></section>
    {:else if !data.list}<p role="alert">Studies could not be loaded. Check your signal and open this page again.</p>
    {:else}
      {#if inIt.length}<section aria-labelledby="i-h"><h2 id="i-h">Studies you are in</h2><ul>{#each inIt as s (s.id)}<li><a href="/privacy/research/{s.id}">{s.title}</a><span>{s.closed ? 'Closed. You can still leave.' : 'You can leave at any time.'}</span></li>{/each}</ul><a class="back" href="/privacy/research/helped">Your data helped: what studies found</a></section>{/if}
      <section aria-labelledby="o-h"><h2 id="o-h">Studies you can join</h2>
        {#if open.length}<ul>{#each open as s (s.id)}<li><a href="/privacy/research/{s.id}">{s.title}</a><span>{s.tier === 'B' ? 'Questions over some time.' : 'An interview or a group talk.'}</span></li>{/each}</ul>
        {:else}<p>No study is open for you now. An ethics committee must approve each one first.</p>{/if}</section>
    {/if}
    <a class="back" href="/?screen=privacy" data-sveltekit-reload>Back to the privacy centre</a>
  </main>
</LookPage>

<style>
  .res, section { display: flex; flex-direction: column; gap: var(--rel-md); } section { gap: 8px; }
  h1, h2, p { margin: 0; overflow-wrap: anywhere; } h2 { font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .said, .err { font-weight: 700; } form { display: flex; flex-direction: column; gap: 8px; }
  ul { list-style: none; margin: 0; padding: 0; } li { display: flex; flex-direction: column; padding: 8px 0; border-top: 1px solid var(--t-line); overflow-wrap: anywhere; } li span { color: var(--t-muted); }
  li a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; align-self: flex-start; }
</style>
