<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const k = $derived(form?.kept), picked = $derived(k?.who ?? data.to);
</script>

<!-- F358 (PR-44, N112), staff side. ⟦COPY-UNREVIEWED⟧ The line that brings a name up is not decided by the operator. Plain. Server-only (csr = false). -->
<svelte:head><title>Check in with a professional</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-44-CHECKIN">
  <h1>Check in with a professional</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.sentNow}<p class="box" role="status">Sent. He is told.</p>{/if}
  {#if data.down}<p class="box" role="alert">This could not be loaded. Open the page again in a moment.</p>
  {:else}
    <h2>Look at these first</h2>
    {#if data.look.length}<ul class="plain" data-look>{#each data.look as l (l.who)}<li>{l.who}: {l.notGood} of the last {l.of} men who answered said "not good".</li>{/each}</ul><p>A number is a reason to ask, not a finding. Nothing happens to anybody by itself.</p>
    {:else}<p>Nobody. A name shows here when many of the last ten men who answered said "not good".</p>{/if}
    <h2>Ask how it goes</h2>
    {#if !data.who.length}<p>There is no checked professional to ask yet.</p>
    {:else}<form method="POST" class="fields"><input type="hidden" name="key" value={k?.key ?? data.key} />
      <label>Who<select name="who" required><option value="">Pick one</option>{#each data.who as w (w)}<option selected={picked === w}>{w}</option>{/each}</select></label>
      <label for="ask">What you ask</label><p id="ask-hint">He reads your words and your name, and answers once. Don't say what one man answered, or who he is.</p>
      <textarea id="ask" name="words" rows="5" required maxlength={data.most} aria-describedby="ask-hint">{k?.words ?? ''}</textarea><button>Send</button></form>{/if}
    <h2>Asked before</h2>
    {#if data.list.length}<ul class="plain" data-asked>{#each data.list as q (q.id)}<li><b>{q.to}</b><p class="say">{q.ask}</p><p>{q.by ?? 'Somebody who has left'}, {WHEN.format(q.askedAt)}</p>{#if q.answer !== null}<p class="say">His answer: {q.answer}</p>{:else}<p>No answer yet.</p>{/if}</li>{/each}</ul>
      {#if data.total > data.list.length}<p>The newest {data.list.length} of {data.total} are shown. Older ones are in each professional's own data copy.</p>{/if}
    {:else}<p>Nobody was asked yet.</p>{/if}
  {/if}
  <a class="back" href="/admin/sessions">Sessions</a>
</main>

<style>
  .say { white-space: pre-line; overflow-wrap: anywhere; }
  select, textarea { width: 100%; box-sizing: border-box; }
  .plain li { padding-bottom: 10px; border-bottom: 1px solid var(--line); }
</style>
