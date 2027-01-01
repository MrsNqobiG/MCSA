<!-- F38: what men wrote to the team, and the one place it is answered. Plain words. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import { TOPICS } from '$lib/contact-topics';
  let { data, form } = $props();
  /** L942: the answer he typed, when the note it was for has no box here any more */
  const unboxed = $derived(form?.bad && form.answer?.trim() && !data.notes.some((n) => n.id === form.id) ? form.answer : '');
  onMount(() => document.getElementById('desk-said')?.focus()); // there from the start: a screen reader would not say it
</script>

<svelte:head><title>Messages to the team · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-CONTACT">
  <h1>Messages to the team</h1>
  <p class="lede">Oldest first. One answer each, and he reads it in the app. Give no medical or legal advice. If a man sounds in danger, point him to the help page and tell the professional on call.</p>
  {#if form?.message}<p id="desk-said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}
  {#if unboxed}<p>What you wrote:</p><p class="words">{unboxed}</p>{/if}<!-- L942 ⟦COPY-UNREVIEWED⟧ -->
  {#if data.notes.length}
    <ul>{#each data.notes as n, i (n.id)}
      <li>
        <p class="lk-meta">{TOPICS[n.topic]} · {n.from} · {n.when}</p>
        <p class="words">{n.words}</p>
        <form method="POST" action="?/answer">
          <input type="hidden" name="id" value={n.id}>
          <label for="a-{i}">Your answer to {n.from}</label>
          <textarea id="a-{i}" name="answer" rows="4" maxlength="1000" required defaultValue={form?.bad && form.id === n.id ? form.answer : ''}></textarea>
          <button class="lk-btn">Send answer</button>
        </form>
      </li>
    {/each}</ul>
    {#if data.notes.length === 50}<p>These are the 50 oldest. Answer some to see the rest.</p>{/if}
  {:else}<p>Nobody is waiting{data.lost.length ? ' with words we can read, among the notes we looked at' : ''}.</p>{/if}
  {#if data.lost.length}
    <h2>Notes that can't be opened</h2>
    <p>The fault is on our side. Ask whoever runs the server to check the field keys first: if a key is only missing, the words come back.{data.canTell ? ' If they are gone for good, tell the man, so he can write again.' : ''}</p><!-- ⟦COPY-UNREVIEWED⟧ -->
    {#if !data.canTell}<p>This server has no field key, so no note opens here. The key has to be put back first.</p>{/if}
    <ul>{#each data.lost as n (n.id)}
      <li>
        <p class="lk-meta">{TOPICS[n.topic]} · {n.from} · {n.when}</p>
        {#if n.told}<p>He has been told.</p>
        {:else if data.canTell}<form method="POST" action="?/tell"><input type="hidden" name="id" value={n.id}><button class="lk-btn ghost" aria-label="Tell him his words were lost: {n.from}, sent {n.when}">Tell him his words were lost</button></form>{/if}
      </li>
    {/each}</ul>
    {#if data.more}<p>There are more.{data.canTell ? ' Tell some of these men and load the page again to see them.' : ''}</p>{/if}
  {/if}
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  p { margin: 0; overflow-wrap: anywhere; }
  .words { white-space: pre-wrap; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li, form { display: flex; flex-direction: column; gap: 10px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
