<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import mod from '../../../../config/moderation.v0.json';
  let { data, form } = $props();
  const kept = $derived((form && 'kept' in form ? form.kept : {}) as Record<string, string>), when = (at: string) => WHEN.format(new Date(at));
</script>

<!-- MD-13 Next-shift review (L975). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Words nobody checked yet</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-13">
  <h1>Words nobody checked yet</h1>
  <p>Men wrote these on a rally while no moderator was on shift. The others can already read them, marked "In review". Oldest first.</p>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'done' in form && form.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert">These words could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.withReview}<p class="box" data-review>{data.withReview === 1 ? 'One more is' : `${data.withReview} more are`} with the review queue. A man there may not be okay, so nothing is decided about it here. <a href="/review">Review queue</a></p>{/if}
    {#if !data.items.length}<p>Nothing came in while nobody was on.</p>{/if}
    {#each data.items as w, i (w.id)}
      <article class="box" data-word aria-labelledby="w-{w.id}">
        <h2 id="w-{w.id}">Number {i + 1}, in {w.room}</h2>
        <p>{w.handle}, {when(w.at)}. The rally opened {when(w.openedAt)}.{w.closed ? ' Its author has since turned replies off.' : ''}</p>
        <h3>The rally</h3><p class="words">{w.about}</p>
        <h3>His words</h3><p class="words">{w.words}</p>
        <p>Does he sound like he is not okay? Don't remove it. Leave it, and bring in a person who can help.</p>
        <form method="POST" action="?/decide&why={encodeURIComponent(data.why)}">
          <input type="hidden" name="id" value={w.id} /><input type="hidden" name="seen" value={w.seen} />
          <button name="decision" value="keep" aria-label="Keep it: number {i + 1}">Keep it</button>
        </form>
        <details open={kept.id === w.id && kept.decision === 'remove'}>
          <summary>Remove number {i + 1}</summary>
          <form method="POST" action="?/decide&why={encodeURIComponent(data.why)}">
            <input type="hidden" name="id" value={w.id} /><input type="hidden" name="seen" value={w.seen} />
            <label>The rule he broke <select name="rule" value={kept.id === w.id ? kept.rule : ''}><option value="">Pick a rule</option>{#each mod.rules as r (r.id)}<option value={r.id}>{r.label}</option>{/each}</select></label>
            <label>A line to him (he reads this) <textarea name="toHim" rows="2" maxlength="300" value={kept.id === w.id ? kept.toHim : ''}></textarea></label>
            <button name="decision" value="remove" aria-label="Remove it: number {i + 1}">Remove it</button>
          </form>
        </details>
      </article>
    {/each}
    {#if data.more}<p>{data.more} more waiting. They show here as you decide these.</p>{/if}
  {/if}
  <p><a href={data.back}>Back to reports</a></p>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  h2, p { overflow-wrap: anywhere; }
  label { display: block; margin-top: 12px; }
  select, textarea { display: block; width: 100%; box-sizing: border-box; min-height: 48px; font: inherit; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 700; }
</style>
