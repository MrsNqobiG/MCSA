<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const ROLE: Record<string, string> = { member: 'Men', expert: 'Professionals', moderator: 'Moderators', admin: 'Admins' }, AS: Record<string, string> = { member: 'Sign in as one of the men.', grootman: 'Sign in as a man who is a grootman.', expert: 'Sign in as a professional.', moderator: 'Sign in as a moderator.', admin: 'You are signed in for this one.', '': 'No sign-in needed.' };
  const d = $derived(data.demo);
</script>

<!-- AD-16 Demo and hallway-test controls (F244). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Demo and hallway test</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="AD-16">
  <h1>Demo and hallway test</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did}<p class="box" role="status">Saved: {data.did}.</p>{/if}
  {#if !d}<p class="box" role="alert">This page could not be loaded in full. Open it again in a moment.</p>
  {:else}
    <p class="box" data-demo={d.on ? 'on' : 'off'}>{#if d.on}<b>Demo is on.</b> Made-up accounts and made-up words only. No real person's things.{:else}<b>Demo is off.</b> Do not show or test on this app: it is set up for real men.{/if}</p>
    {#if d.open.length}
      <p>Demo can't be turned off here. {d.open.length === 1 ? '1 thing' : `${d.open.length} things`} must be signed by a person before real men use MCSA.</p>
      <details><summary>What must still be signed</summary><ul>{#each d.open as t (t)}<li>{t}</li>{/each}</ul></details>
    {/if}
  {/if}

  <h2>In a hallway test</h2>
  <ul class="rows">
    <li>Testers use the made-up accounts. They write nothing about themselves.</li>
    <li>Nobody is on call for them. Tell them so before they start.</li>
    <li>"I'm not safe" shows the real numbers. Its request is not marked as a demo yet, so ask testers not to send one.</li>
    <li>If a tester is not all right, stop the test and open the help page with him.</li>
  </ul>

  <h2>Made-up accounts</h2>
  {#if d}<ul class="rows">{#each d.accounts as a (a.role)}<li data-role={a.role}><b>{ROLE[a.role]}</b><span>{a.handles.length ? a.handles.join(', ') + (a.more ? ` and ${a.more} more` : '') : 'None on this app.'}</span></li>{/each}</ul>
    <p>The passphrases are never shown here. They are in the file the set-up made on the demo computer.</p>{/if}

  <h2>Paths to show</h2>
  <p>These are a first suggestion. Nobody has chosen the final screens yet.</p>
  {#each data.paths as p (p.id)}
    {@const last = d?.last[p.id]}
    <section aria-labelledby="path-{p.id}" data-path={p.id}>
      <h3 id="path-{p.id}">{p.name}</h3>
      <p>{AS[p.as]}</p>
      <ol>{#each p.steps as s, i (i)}<li>{s.do}{#if s.open} <a class="back" href={s.open} aria-label="Open step {i + 1} of {p.name}">Open</a>{/if}</li>{/each}</ol>
      {#if d}<p data-last>{#if !last}Nobody has walked it yet.{:else}Last walked {FMT_DATE_TIME.format(new Date(last.at))}{last.who ? ` by ${last.who}` : ''}: {last.stuckAt ? `step ${last.stuckAt} went wrong.` : 'all of it worked.'}{/if}</p>{/if}
      <form method="POST" action="?/walked" class="fields"><input type="hidden" name="path" value={p.id} />
        <label>How did it go?<select name="how" required><option value="">Pick one</option><option value="well">All of it worked</option>{#each p.steps as _, i (i)}<option value={i + 1}>Step {i + 1} went wrong</option>{/each}</select></label>
        <button aria-label="Save how it went: {p.name}">Save</button></form>
    </section>
  {/each}

  <h2>Start again with fresh data</h2>
  <p>This is done on the demo computer, not here, because it deletes everything and builds it new. It refuses any app that is not a demo.</p>
  <p><code>node tools/demo-db.mjs --reset</code></p>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; overflow-wrap: anywhere; }
  h3 { letter-spacing: 0; text-transform: none; margin: 0; }
  section { border-top: 1px solid var(--line); padding: 16px 0; display: flex; flex-direction: column; gap: 10px; }
  ol, ul { margin: 0; padding-left: 22px; } li { margin: 6px 0; }
  code { overflow-wrap: anywhere; font-size: 15px; }
  select { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
