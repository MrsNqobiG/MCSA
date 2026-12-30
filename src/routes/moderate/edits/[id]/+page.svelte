<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const a = $derived(data.ask), at = (d: string) => FMT_DATE_TIME.format(new Date(d)), n = $derived(a?.before.length ?? 0);
</script>

<!-- MD-16 Send edit history to a professional (F227). ⟦COPY-UNREVIEWED⟧ Everything that would be sent is on this page: that is the check before he sends. Server-only (csr = false). -->
<svelte:head><title>Send earlier versions?</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-16">
  <h1>Send earlier versions?</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !a}<p>This was answered already, or the post is gone.</p>
  {:else if a.mine}<p class="box">This is about your own post, so a different moderator decides.</p>
  {:else}
    <p><b>{a.by}</b>, a verified professional, asked {at(a.at)}. The reason:</p>
    <p class="words">{a.reason}</p>
    <h2>What would be sent</h2>
    <ol class="rows">{#each a.before as b, i (i)}<li data-version><p class="words">{b.body}</p><p>Until he changed it, <time datetime={b.at}>{at(b.at)}</time></p></li>{/each}</ol>
    <h2>The post by {a.handle}, as it is now</h2>
    <p class="words">{a.body}</p>
    <h2>Your answer</h2>
    <p>If you say yes, only {a.by} can read them, for {data.days} days. It can't be taken back once it is read. {a.handle} sees in his own log that something of his was read, not why.</p>
    <form method="POST" class="fields">
      <input type="hidden" name="seen" value={n} />
      <label>Your reason<textarea name="note" rows="3" required maxlength={data.most}>{form?.note ?? ''}</textarea></label>
      <p>If you send, your reason goes in the log. If you say no, the professional reads it. Write nothing about a man's health.</p>
      <button name="send" value="yes">Send {n === 1 ? 'this version' : `these ${n} versions`} to {a.by}</button>
      <button class="ghost" name="send" value="no">Say no</button>
    </form>
  {/if}
  <a class="back" href="/moderate/edits?why={encodeURIComponent(data.why)}">Back without answering</a>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { padding: 14px 0; border-bottom: 1px solid var(--line); }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
  .fields label, textarea { display: block; width: 100%; box-sizing: border-box; }
  button { max-width: 100%; overflow-wrap: anywhere; }
</style>
