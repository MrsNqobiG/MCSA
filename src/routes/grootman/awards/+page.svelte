<!-- GM-28 Grootman awards (F252). ⟦COPY-UNREVIEWED⟧ One for every grootman, no winner, for him alone. Nothing leaves without his tap. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { shareAward } from '$lib/share-award';
  let { data, form } = $props();
  let busy = $state(false), shared = $state(''), said = $state('');
  const kept = $derived((form && 'kept' in form ? form.kept : null) as Record<string, string> | null);
  const day = (m: string, o: Intl.DateTimeFormatOptions) => new Date(m + 'T12:00:00Z').toLocaleDateString('en-ZA', o), month = (m: string) => day(m, { month: 'long', year: 'numeric' });
  async function share(a: { month: string; name: string }) { shared = a.month; said = ''; const now = await shareAward(a.name, "The men I'm a grootman with"); if (shared === a.month) said = now; }
  const send = () => { busy = true; return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; }; };
</script>

<svelte:head><title>Grootman awards · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="aw" data-screen-code="GM-28">
  <h1>Grootman awards</h1>
  {#if form && 'message' in form}<p role="alert"><strong>{form.message}</strong></p>{:else if form && 'done' in form}<p role="status"><strong>{form.done}</strong></p>{/if}
  {#if data.down}<p role="alert">The awards could not be loaded. Check your signal and open this page again.</p>
  {:else}
    <p>Every grootman gets one each month. There's no winner.</p>
    {#if !data.running}<p role="status">The awards are not running yet. A person must read the names first.</p>{/if}
    {#if data.mine.length}
      <section aria-labelledby="mine-h"><h2 id="mine-h">Yours</h2>
        <ul>{#each data.mine as a (a.month)}<li><p class="small">{month(a.month)}</p><p class="name">{a.name}</p>
          <button type="button" class="lk-btn sm ghost" aria-label="Share {a.name}, {month(a.month)}" onclick={() => share(a)}>Share</button><p class="small" role="status">{shared === a.month ? said : ''}</p></li>{/each}</ul>
        <p class="small">Only you see this. It leaves the app only if you share it.</p></section>
    {:else if data.groot && data.running}<p role="status">Yours comes on {day(data.next, { day: 'numeric', month: 'long' })}.</p>{/if}
    {#if data.men.length}
      <section aria-labelledby="sug-h"><h2 id="sug-h">Suggest one</h2>
        <p>Pick the one that fits him, or leave him open. Nobody is ever told who suggested what.</p>
        <form method="POST" use:enhance={send}>
          {#each data.men as m, i (m.handle)}
            <input type="hidden" name="who" value={m.handle} /><label for="aw-{i}">{m.handle}</label>
            <select id="aw-{i}" name="name" value={kept ? (kept[m.handle] ?? '') : (m.pick ?? '')}><option value="">Leave him open</option>{#each data.names as n (n)}<option>{n}</option>{/each}</select>
          {/each}
          <button class="lk-btn wide" disabled={busy}>{busy ? 'Saving…' : 'Save my suggestions'}</button>
        </form>
        <p class="small">The name most men picked for him is his on {day(data.next, { day: 'numeric', month: 'long' })}. When too few men could pick for him, the app chooses, so nobody can guess who did.</p></section>
    {:else if data.running && !data.groot && !data.mine.length}<p role="status">This page is for grootmen and the men they walk with.</p>{/if}
  {/if}
  <p class="links">{#if data.groot}<a href="/grootman">Your men</a>{:else}<a href="/?screen=bigbro" data-sveltekit-reload>My grootman</a>{/if}<a href="/profile/awards">My awards</a></p>
</main>
</LookPage>

<style>
  .aw, section, form { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  main h2 { margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-text); font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 14px 0; border-top: 1px solid var(--t-line); }
  .name { font: 500 calc(22px * var(--lk-a)) / 1.25 var(--lk-display); }
  .small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  form { gap: 8px; } form .lk-btn { margin-top: 8px; }
  label { font-weight: 700; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  select { min-height: 48px; width: 100%; padding: 0 12px; margin-bottom: 8px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); }
  .links { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
