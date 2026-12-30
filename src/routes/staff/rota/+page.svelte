<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const DUTY = { first: 'On call', backup: 'Backup', moderator: 'Moderator' } as const, at = (d: string) => FMT_DATE_TIME.format(new Date(d)), home = $derived(data.role === 'expert' ? '/expert' : data.role === 'admin' ? '/admin' : '/moderate');
  const DID: Record<string, string> = { asked: 'Your colleagues can see it now. It is yours until an admin agrees to the swap.', kept: 'You keep the shift.', taking: 'Thank you. An admin is asked to agree, and you will be told.', let_go: 'It is open to the others again, and your colleague is told.' };
</script>
{#snippet press(act: string, id: string, words: string, when: string)}<form method="POST" action="?/{act}"><input type="hidden" name="id" value={id} /><button class="ghost" aria-label="{words}: {when}">{words}</button></form>{/snippet}

<!-- N66 (F238): my shifts on the plan. ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your planned shifts</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page">
  <h1>Your planned shifts</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">Your shifts could not be loaded. Open this page again in a moment.</p>
  {:else if data.shifts.length}
    <p>Say yes or no to each. You can change your answer until it starts. A no needs no reason.</p>
    {#if data.role === 'expert'}<p>This does not switch your alerts on. When your shift starts, put yourself on call.</p>{/if}
    {#if !data.cuts}<p role="alert">We could not check for power cuts just now.</p>{/if}
    <ul class="rows">{#each data.shifts as s (s.id)}<li data-answer={s.answer ?? 'none'}><b>{DUTY[s.duty]}</b><span>{at(s.from)} to {at(s.to)}</span><span>{s.answer === 'yes' ? 'You said yes.' : s.answer === 'no' ? 'You said no. The team finds somebody else.' : 'You have not answered yet.'}</span>
      {#each data.cuts?.[s.id] ?? [] as c (c.where + c.from)}<p class="box" data-cut>A power cut is planned: {c.where.replace('The whole', 'the whole')}, {at(c.from)} to {at(c.to)}. If you are there, charge your phone first, and tell the team if you can't stay reachable.</p>{/each}
      {#if s.from > data.now}<div class="row">{#each ['yes', 'no'] as say (say)}{#if s.answer !== say}<form method="POST" action="?/say"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="say" value={say} /><button class:ghost={say === 'no'} aria-label="{say === 'yes' ? 'Yes, I can' : "No, I can't"}: {at(s.from)}">{say === 'yes' ? 'Yes, I can' : "No, I can't"}</button></form>{/if}{/each}</div>
        {@const w = data.swaps.asked.find((x) => x.shiftId === s.id)}
        {#if w}<p data-swap={w.taker ? 'taken' : 'open'}>{w.taker ? `${w.taker} will take it. An admin still has to agree. Until then it is yours.` : 'You asked your colleagues to take this one. Until somebody does and an admin agrees, it is yours.'}</p>{@render press('keep', w.id, 'I will keep it', at(s.from))}
        {:else if s.answer !== 'no'}{@render press('ask', s.id, 'Ask a colleague to take it', at(s.from))}{/if}{/if}</li>{/each}</ul>
  {:else}<p>Nothing is planned for you.</p>{/if}
  {#if !data.down}
    {#if data.swaps.taking.length}<h2>Shifts you said you will take</h2>
      <p>These are not yours yet. An admin still has to agree, and you will be told.</p>
      <ul class="rows">{#each data.swaps.taking as w (w.id)}<li data-taking={w.by}><b>{DUTY[w.duty]}, for {w.by}</b><span>{at(w.from)} to {at(w.to)}</span>{@render press('let_go', w.id, "I can't after all", at(w.from))}</li>{/each}</ul>{/if}
    <h2>Shifts a colleague asks you to take</h2>
    {#if data.swaps.open.length}<p>Only the ones you are free for. You need not take any.</p>
      <ul class="rows">{#each data.swaps.open as w (w.id)}<li data-open={w.by}><b>{DUTY[w.duty]}, for {w.by}</b><span>{at(w.from)} to {at(w.to)}</span>{@render press('take', w.id, 'I will take it', at(w.from))}</li>{/each}</ul>
      {#if data.swaps.more}<p>There are more than the 50 shown. The rest show here as these are taken.</p>{/if}
    {:else}<p>Nobody is asking now.</p>{/if}
  {/if}
  <a class="back" href={home}>Back to your desk</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 8px; }
</style>
