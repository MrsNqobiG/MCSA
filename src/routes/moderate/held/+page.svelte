<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import mod from '../../../../config/moderation.v0.json';
  let { data, form } = $props();
  const kept = $derived((form && 'kept' in form ? form.kept : {}) as Record<string, string>);
  const WHY = { link: 'It has a web link.', scam_word: "It has a phrase on this room's list.", burst: 'A moderator held it with others that say almost the same.' };
</script>

<!-- MD-07 Held posts (F196). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Posts waiting for a person</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-07">
  <h1>Posts waiting for a person</h1>
  <p>A fixed room rule, or a moderator who saw many posts alike, held these. Nothing is removed until you decide. Only the man himself can see his post until then.</p>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'done' in form && form.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert">These posts could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.own}<p class="box">{data.own === 1 ? 'One of your own posts is' : `${data.own} of your own posts are`} waiting too. A different moderator decides.</p>{/if}
    {#if !data.items.length}<p>Nothing is waiting for you.</p>{/if}
    {#each data.taken as t (t.id)}<p data-taken>Another moderator is reading one. It comes back at the latest {WHEN.format(new Date(t.until))}.</p>{/each}
    {#each data.items as h, i (h.id)}
      <article class="box" data-held={h.kind} aria-labelledby="held-{h.id}">
        <h2 id="held-{h.id}">{h.reply ? 'Reply' : 'Post'} {i + 1}, in {h.room}</h2>
        <p>{h.handle}. Waiting since {WHEN.format(new Date(h.at))}. {WHY[h.kind]}</p>
        <form method="POST" action="?/{h.until ? 'giveBack' : 'take'}&why={encodeURIComponent(data.why)}">
          <input type="hidden" name="id" value={h.id} />{#if h.until}<p>You have this one until {WHEN.format(new Date(h.until))}. Nobody else can decide it.</p>{/if}
          <button class="ghost" aria-label="{h.until ? 'Give it back' : 'Take this one'}: number {i + 1}">{h.until ? 'Give it back' : 'Take this one'}</button>
        </form>
        {#if h.answers}<h3>The post it answers</h3><p class="words">{h.answers}</p><h3>His reply</h3>{/if}
        <p class="words">{h.words}</p>
        <form method="POST" action="?/decide&why={encodeURIComponent(data.why)}">
          <input type="hidden" name="id" value={h.id} /><input type="hidden" name="seen" value={h.seen} />
          <button name="decision" value="approved" aria-label="Let it through: number {i + 1}">Let it through</button>
        </form>
        {#if h.care}
          <!-- L978 -->
          <p><strong>This is with the review queue.</strong> The man may not be okay, so it can't be removed with a rule. If it could hurt other men, cover it: only he sees it then, with the help numbers. Nothing is held against him.</p>
          <form method="POST" action="?/cover&why={encodeURIComponent(data.why)}"><input type="hidden" name="id" value={h.id} /><button class="ghost" aria-label="Cover it for now: number {i + 1}">Cover it for now</button></form>
        {:else}<details open={kept.id === h.id && kept.decision === 'removed'}>
          <summary>Remove number {i + 1}</summary>
          <form method="POST" action="?/decide&why={encodeURIComponent(data.why)}">
            <input type="hidden" name="id" value={h.id} /><input type="hidden" name="seen" value={h.seen} />
            <label>The rule he broke <select name="rule" value={kept.id === h.id ? kept.rule : ''}><option value="">Pick a rule</option>{#each mod.rules as r (r.id)}<option value={r.id}>{r.label}</option>{/each}</select></label>
            <label>A line to him (he reads this) <textarea name="toHim" rows="2" maxlength="300" value={kept.id === h.id ? kept.toHim : ''}></textarea></label>
            <button name="decision" value="removed" aria-label="Remove it: number {i + 1}">Remove it</button>
          </form>
        </details>{/if}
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
