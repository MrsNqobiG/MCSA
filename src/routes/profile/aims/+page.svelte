<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const kept = $derived(form && 'kept' in form ? form.kept : undefined);
  const now = $derived(kept ?? data.now ?? { picks: [] as string[], who: 'nobody' });
  const WHO = [['nobody', 'Nobody. Just me'], ['crews', 'Men in my crews'], ['everyone', 'Any man on MCSA']];
</script>

<!-- N98 What are you working towards? (F172). ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>What are you working towards?</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N98" data-state={data.state}>
  <h1>What are you working towards?</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.state === 'signed_out'}
    <p>Sign in to pick what you are working towards.</p><a class="back" href="/signin">Sign in</a>
  {:else if data.state === 'down'}
    <p class="box" role="alert">Your picks could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.saved && !form}<p class="box" role="status">Saved.</p>{/if}
    {#if data.next.length && !form}
      <h2>A place to start</h2>
      <ul class="rows">{#each data.next as n (n.label)}<li><b>{n.label}</b>
        <a href="/better-man/plans/new?start={n.plan}">Start a Plan: {n.starter}</a>
        <a href="/crews/join?theme={n.theme}">Look for a crew: {n.crew}</a></li>{/each}</ul>
    {/if}
    <form method="POST" class="fields">
      <p>Pick up to {data.most}. You can change them any time, or pick none.</p>
      <div class="two">{#each data.groups as g (g.id)}<fieldset><legend>{g.title}</legend>{#each g.aims as a (a.id)}<label class="tick"><input type="checkbox" name="aim" value={a.id} checked={now.picks.includes(a.id)} /> {a.label}</label>{/each}</fieldset>{/each}</div>
      <fieldset><legend>Who can see them on your profile?</legend>{#each WHO as [v, w] (v)}<label class="tick"><input type="radio" name="who" value={v} checked={now.who === v} /> {w}</label>{/each}</fieldset>
      <button>Done</button>
    </form>
  {/if}
  <a class="back" href="/profile/preview">See how others see you</a>
  <a class="back" href="/profile/edit">Edit profile</a>
</main>

<style>
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 18px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .rows a { min-height: 48px; display: inline-flex; align-items: center; color: var(--ink); }
</style>
