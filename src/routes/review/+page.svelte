<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Reviewer surface: plain copy, no kasi voice. Never shows a tier; the man himself is
  // never told he was "flagged" — that word appears nowhere he can see.
  let { data, form } = $props();
</script>

<svelte:head><title>Distress review queue</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Distress review queue</h1>
  <p class="demo">Demo data — prototype build. The word list and this handling are unsigned by a clinician, a GBV-sector reviewer and a lawyer.</p>

  {#if form && 'message' in form && form.message}<p role="alert">{form.message}</p>{/if}
  {#if 'closed' in data && data.closed === 'course'}
    <!-- L973 ⟦COPY-UNREVIEWED⟧ -->
    <p role="status"><b>A colleague is on shift and has this queue.</b> You haven't done the outside course yet, so these posts are for them now. If nobody else is on, this queue opens to you.</p>
    <p><a href="/moderate">Reports</a> · <a href="/staff/shift">Your shift</a></p>
  {:else if 'closed' in data && data.closed === 'rest'}
    <p role="status"><b>Take ten. The queue holds.</b> You are on a break, and a colleague has this queue. <a href="/staff/shift/care">I'm back</a></p>
  {:else if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if form?.message}<p class="legal" role="alert">{form.message}</p>{:else if form?.uncovered}<p class="legal" role="status">Uncovered. Other men can see it again.</p>{/if}
    {#if data.items.length === 0}<p class="empty">Nothing waiting.</p>{/if}
    {#each data.items as item (item.id)}
      <article class="item" data-legal-open={item.legalOpen}>
        {#if item.legalOpen}<p class="legal" role="note">{data.legalOpenBanner}</p>{/if}
        <p class="meta">{new Date(item.at).toLocaleString()} · {item.post?.handle ?? 'unknown'}{item.post?.is_demo ? ' · demo post' : ''}</p>
        {#if item.post?.deleted}<p class="cats">He has deleted this post. Only this queue still holds it, until you mark it reviewed.</p>{/if}
        {#if item.post?.covered}<p class="cats"><strong>Covered:</strong> other men can't see it. He still needs a person.</p>{/if}
        {#each item.post?.before ?? [] as old, i}<p class="cats">What it said before change {i + 1}:</p><p class="body">{old}</p>{/each}
        {#if item.post?.before.length}<p class="cats">What it says now:</p>
        {:else if item.post?.changed}<p class="cats">He has changed these words since they were flagged. Ask a moderator what it said before you mark this reviewed.</p>{/if}
        <p class="body">{item.post?.body ?? '(post no longer available)'}</p>
        <p class="cats">Pre-sorted as: {item.categories.join(', ')} — a word-list match, not a judgement. You decide.</p>
        <p class="only">The only action here is to offer help and mark this reviewed. This queue cannot remove or penalise a post.</p>
        <form method="POST" action="?/reviewed">
          <input type="hidden" name="id" value={item.id} />
          <button>Mark reviewed</button>
        </form>
      </article>
    {/each}
    {#if data.covered.length}
      <h2>Covered posts</h2>
      <p class="cats">Only the man who wrote it can see each one. It stays covered after you mark it reviewed, until somebody uncovers it.</p>
      {#each data.covered as c, i (c.id)}
        <article class="item">
          <p class="meta">{c.handle} · covered {new Date(c.at).toLocaleString()}</p>
          <p class="body">{c.body}</p>
          <form method="POST" action={`?why=${encodeURIComponent(data.why ?? '')}&/uncover`}><input type="hidden" name="id" value={c.id} /><button aria-label="Uncover it: post {i + 1} of {data.covered.length}">Uncover it</button></form>
        </article>
      {/each}
    {/if}
  {/if}
  <AppLink />
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 19px; margin: 12px 0 0; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .why { display: flex; flex-direction: column; gap: 8px; }
  label { font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  .empty { color: var(--muted); }
  .item { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; min-width: 0; overflow-wrap: anywhere; } /* L988: a long word breaks; it never pushes the queue off the screen */
  .legal { margin: 0; padding: 10px 12px; border: 2px solid var(--ink); border-radius: 10px; font-weight: 700; font-size: 13.5px; background: var(--paper); }
  .meta, .cats, .only { margin: 0; font-size: 12.5px; color: var(--muted); }
  .body { margin: 0; font-size: 16px; }
</style>
