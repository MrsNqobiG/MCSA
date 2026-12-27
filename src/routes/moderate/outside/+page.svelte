<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), wait = $derived(data.list?.filter((o) => !o.decision) ?? []), done = $derived(data.list?.filter((o) => o.decision) ?? []);
  const KINDS: [string, string][] = [['child', 'A child'], ['vulnerable', 'An older or disabled person'], ['sexual', 'A sexual crime'], ['child_images', 'Pictures of child abuse']];
</script>

<!-- N55 Statutory report (L980). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ all of it. No law is quoted as if it were settled. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>When the law may need a report</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N55">
  <h1>When the law may need a report</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.did === 'noted'}<p class="box" role="status">Saved. The team was asked to decide. Nothing was sent outside MCSA.</p>{:else if data.did === 'decided'}<p class="box" role="status">Your decision is written down. Nothing was sent outside MCSA.</p>{/if}
  <p><b>People make these reports, never the app.</b> MCSA keeps the facts and who decided. The rules and the words are still with our lawyer.</p>
  <p class="box">If somebody is in danger now, don't wait for this page. The numbers are on <a href="/help" data-sveltekit-reload>the help page</a>.</p>

  <h2>Waiting for a person to decide</h2>
  {#if !data.list}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if wait.length}
    <p>Reading the facts is written down, with your reason.</p>
    {#each wait as o (o.id)}<form method="GET" action="/moderate/outside/{o.id}" class="fields line"><p>From {o.by ?? 'a colleague who left'}, {at(o.at)}</p>
      <label>Why you open it<input name="why" required maxlength="200" /></label><button class="ghost" aria-label="Read it and decide, from {at(o.at)}">Read it and decide</button></form>{/each}
  {:else}<p>Nothing is waiting.</p>{/if}

  <h2>Write down the facts</h2>
  <form method="POST" class="fields">
    <fieldset><legend>Who or what is it about?</legend>{#each KINDS as [k, words] (k)}<label class="tick"><input type="radio" name="kind" value={k} required checked={form?.kind === k} /> {words}</label>{/each}</fieldset>
    <label>What you know<textarea name="facts" rows="6" required maxlength={data.most} aria-describedby="only">{form?.facts ?? ''}</textarea></label>
    <p id="only">Only the facts: what was said, when, and where you read it. Not what you think of him. Don't copy or describe a picture. Moderators and admins can read this.</p>
    {#if data.from}<p>It is kept with the report you came from. That report stays as it is.</p>{/if}
    <button>Save, and ask the team</button>
  </form>

  {#if done.length}<h2>Decided</h2>
    {#each done as o (o.id)}<form method="GET" action="/moderate/outside/{o.id}" class="fields line"><p>{o.decision === 'report' ? 'A person reports it' : 'No report'}. Decided by {o.decidedBy ?? 'a colleague who left'}, {at(o.decidedAt!)}</p>
      <label>Why you open it<input name="why" required maxlength="200" /></label><button class="ghost" aria-label="Read it again, decided {at(o.decidedAt!)}">Read it again</button></form>{/each}{/if}
  <a class="back" href="/moderate">Back to the reports</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 600; padding: 0; }
  .line { border-bottom: 1px solid var(--line); padding-bottom: 14px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
</style>
