<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
  const r = $derived(data.report), when = (at: string) => WHEN.format(new Date(at));
  const what = { post: 'a post', member: 'a member profile', shoutout: 'a shoutout', dm: 'a private message thread' };
</script>

<!-- MD-08 Report detail and MD-15 Edit history, reading only (F169). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>One report</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-08">
  <h1>{r ? `Report about ${what[r.kind]}` : 'One report'}</h1>
  {#if data.down}
    <p class="box" role="alert">This report could not be loaded. Open this page again in a moment.</p>
  {:else if !r}
    <p>This report is not open any more. Someone may have decided it already.</p>
  {:else}
    {#if r.isDemo}<p class="box">Demo content. No real man wrote it.</p>{/if}
    <p>Sent in {when(r.filedAt)}.{r.others ? ` ${r.others} more open ${r.others === 1 ? 'report' : 'reports'} about the same thing.` : ''}</p>
    <p>{r.reason ? `The reporter wrote: ${r.reason}` : 'The reporter gave no reason.'}</p>

    {#if r.gone}<p>The author deleted this post. You can still close the report.</p>
    {:else if r.post}
      <h2>What was reported</h2>
      <section class="box" aria-label="What was reported" data-reported>
        <p class="words">{r.post.body}</p>
        <p class="by">{r.post.handle}, <time datetime={r.post.at}>{when(r.post.at)}</time>{r.post.editedAt ? '. Edited' : ''}{r.post.hidden ? '. Already taken down' : ''}</p>
      </section>
      {#if r.post.before.length}
        <details><summary>Earlier versions ({r.post.before.length})</summary>
          {#each r.post.before as b, i (i)}<div class="line"><p class="words">{b.body}</p><p class="by">Until he changed it, <time datetime={b.at}>{when(b.at)}</time></p></div>{/each}</details>
      {/if}

      <h2>The thread it is in</h2>
      {#if r.answers === 'trusted'}<p>It answers a post its author shared only with men he trusts, so that one is not shown here.</p>
      {:else if r.answers}<div class="line"><p class="words">{r.answers.body}</p><p class="by">{r.answers.handle}, <time datetime={r.answers.at}>{when(r.answers.at)}</time>. The post it answers</p></div>{/if}
      {#each r.replies as t, i (i)}<div class="line" data-reported={t.reported ? 'yes' : undefined}><p class="words">{t.reported ? 'The reported reply' : t.body}</p><p class="by">{t.handle}, <time datetime={t.at}>{when(t.at)}</time></p></div>
      {:else}{#if !r.answers}<p>Nobody has replied.</p>{/if}{/each}
      {#if r.more}<p>A long thread: these are the replies nearest to it.</p>{/if}

      {#if r.room}<h2>{r.room.name}: its rules</h2>
        {#if r.room.rules.length}<ul>{#each r.room.rules as rule, i (i)}<li>{rule}</li>{/each}</ul>{:else}<p>This Fireside has no rules of its own. The house rules hold.</p>{/if}{/if}
    {:else if r.kind === 'dm'}<p>You can't see private messages. Decide on what the reporter wrote.</p>{/if}

    <h2>Decided before</h2>
    {#each r.earlier as e, i (i)}<div class="line"><p><b>{e.decision === 'removed' ? 'Removed' : 'Kept'}</b> by {e.by ?? 'a moderator whose account is gone'}, <time datetime={e.at}>{when(e.at)}</time></p><p class="words">{e.note}</p></div>
    {:else}<p>Nobody has decided about this before.</p>{/each}
  {/if}
  <a class="back" href={r ? `${data.back}#report-${r.id}` : data.back}>{r ? 'Decide, on the reports page' : 'Back to the reports'}</a>
</main>

<style>
  .line { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .by { font-size: 14px; color: var(--muted); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 600; }
</style>
