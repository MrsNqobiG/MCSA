<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import PlainForms from '$lib/PlainForms.svelte';
  let { form } = $props();
  const m = $derived(form?.man), when = (d: string) => FMT_DATE_TIME.format(new Date(d)), why = $derived(encodeURIComponent(form?.why ?? ''));
  const TOLD = { removal: 'Removed', timeout: 'Paused', warning: 'Warned' }, KIND = { post: 'A post of his', shoutout: 'A shoutout of his', member: 'About him', dm: 'About a private message' };
</script>

<!-- MD-10, opened by a man's name (L981). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>One man</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-10">
  <h1>{m ? m.handle : 'Look up one man'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if m?.self}<p class="box">This is you. What the team told you is on your own pages.</p>
  {:else if m}
    <p>He can see in his own log that staff read about him. He is not told why.</p>
    {#if m.staff}<p class="box">He works here. An admin looks after his role.</p>{/if}
    {#if m.ban}<p class="box">{m.ban === 'asked' ? 'A ban was asked for. An admin decides it.' : 'He is banned now.'} <a href="/moderate/bans">Bans</a></p>{/if}
    <h2>What he was told before</h2>
    {#if m.told.length}
      {#each m.told as t, i (i)}<div class="line"><p><b>{TOLD[t.kind]}</b>{t.room ? ` in ${t.room}` : ''}, <time datetime={t.at}>{when(t.at)}</time>{t.undone ? '. Taken back after a second look' : ''}</p><p class="words">{t.reason}</p></div>{/each}
      {#if m.more}<p>There are older ones. Only the newest 50 are shown.</p>{/if}
    {:else}<p>Nothing. No post of his was removed, and he was not warned or paused.</p>{/if}
    <h2>Open reports about him</h2>
    {#if m.open.length}<ul class="rows">{#each m.open as r (r.id)}<li><a class="back" href="/moderate/report/{r.id}?why={why}">{KIND[r.kind]}, reported {when(r.at)}</a></li>{/each}</ul>
    {:else}<p>Nobody has an open report about him.</p>{/if}
    <p>Warn him, pause him in a room, remove a post or ask for a ban from one of these reports. Nothing can be done to a man without a report.</p>
  {/if}

  {#if !m || m.self}
    <form method="POST" class="fields">
      <label>His name in the app<input name="name" required maxlength="64" value={form?.name ?? ''} autocomplete="off" /></label>
      <label>Why you look him up<input name="why" required maxlength="200" value={form?.why ?? ''} /></label>
      <p>Each time you look is written down with your reason, also when nobody has the name. Don't write anything about his health.</p>
      <button>Look him up</button>
    </form>
  {/if}
  <a class="back" href="/moderate{why ? `?why=${why}` : ''}">Back to the reports</a>
</main>

<style>
  .words { overflow-wrap: anywhere; }
  h1 { overflow-wrap: anywhere; }
  .line, .rows li { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
  .rows { list-style: none; padding: 0; margin: 0; }
</style>
