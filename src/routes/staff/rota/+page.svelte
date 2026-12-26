<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const DUTY = { first: 'On call', backup: 'Backup', moderator: 'Moderator' } as const, at = (d: string) => FMT_DATE_TIME.format(new Date(d)), home = $derived(data.role === 'expert' ? '/expert' : data.role === 'admin' ? '/admin' : '/moderate');
</script>

<!-- N66 (F238): my shifts on the plan. ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your planned shifts</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page">
  <h1>Your planned shifts</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">Your shifts could not be loaded. Open this page again in a moment.</p>
  {:else if data.shifts.length}
    <p>Say yes or no to each. You can change your answer until it starts. A no needs no reason.</p>
    {#if data.role === 'expert'}<p>This does not switch your alerts on. When your shift starts, put yourself on call.</p>{/if}
    {#if !data.cuts}<p role="alert">We could not check for power cuts just now.</p>{/if}
    <ul class="rows">{#each data.shifts as s (s.id)}<li data-answer={s.answer ?? 'none'}><b>{DUTY[s.duty]}</b><span>{at(s.from)} to {at(s.to)}</span><span>{s.answer === 'yes' ? 'You said yes.' : s.answer === 'no' ? 'You said no. The team finds somebody else.' : 'You have not answered yet.'}</span>
      {#each data.cuts?.[s.id] ?? [] as c (c.where + c.from)}<p class="box" data-cut>A power cut is planned: {c.where.replace('The whole', 'the whole')}, {at(c.from)} to {at(c.to)}. If you are there, charge your phone first, and tell the team if you can't stay reachable.</p>{/each}
      {#if s.from > data.now}<div class="row">{#each ['yes', 'no'] as say (say)}{#if s.answer !== say}<form method="POST"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="say" value={say} /><button class:ghost={say === 'no'} aria-label="{say === 'yes' ? 'Yes, I can' : "No, I can't"}: {at(s.from)}">{say === 'yes' ? 'Yes, I can' : "No, I can't"}</button></form>{/if}{/each}</div>{/if}</li>{/each}</ul>
  {:else}<p>Nothing is planned for you.</p>{/if}
  <a class="back" href={home}>Back to your desk</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 8px; }
</style>
