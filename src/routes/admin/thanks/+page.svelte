<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const k = $derived(form?.kept);
</script>

<!-- PR-44, staff side: thank a professional (F247). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Thank a professional</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-44-STAFF">
  <h1>Thank a professional</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.sentNow}<p class="box" role="status">Sent. He is told.</p>{/if}
  <p>He reads your words and your name. Men never see it. Thank him for what he did, never for a rating, and never write about a man he saw.</p>
  {#if data.down}<p class="box" role="alert">This could not be loaded. Open the page again in a moment.</p>
  {:else if !data.who.length}<p>There is no checked professional yet.</p>
  {:else}<form method="POST" class="fields"><input type="hidden" name="key" value={k?.key ?? data.key} />
    <label>Who<select name="who" required><option value="">Pick one</option>{#each data.who as w (w)}<option selected={k?.who === w}>{w}</option>{/each}</select></label>
    <label>Your words<textarea name="words" rows="4" required maxlength={data.most.words}>{k?.words ?? ''}</textarea></label>
    <label>Award name (if it is one)<input name="award" maxlength={data.most.award} value={k?.award ?? ''} /></label><button>Send</button></form>{/if}
  {#if data.sent.length}<h2>Sent lately</h2><ul class="rows">{#each data.sent as t (t.id)}<li id="t-{t.id}"><b>To {t.to}{t.award ? `: ${t.award}` : ''}</b><span class="say">{t.words}</span><span>{t.by ?? 'Somebody who has left'}, {FMT_DAY.format(new Date(t.at))}</span></li>{/each}</ul>
    {#if data.next}<a class="back" href="/admin/thanks?pages={data.next}#t-{data.sent.at(-1)?.id}">Show older ones</a>{/if}{/if}
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; margin: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 12px 0; display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; }
  .say { white-space: pre-line; }
  input:not([type='hidden']), select, textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
</style>
