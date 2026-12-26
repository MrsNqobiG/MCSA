<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d));
  const LINE = { waiting: 'Waiting for a moderator.', sent: 'Sent to you.', refused: 'The answer was no.', over: 'Your time to read them is over.', deleted: 'He deleted his post, so there is nothing to read.' };
</script>

<!-- PR-31 Ask for edit history (F227). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Earlier versions of a post</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-31">
  <h1>Earlier versions of a post</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.sent}<p class="box" role="status">Asked. A moderator reads it, and you get a notice.</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>When a man changes his post, everyone sees "Edited". What it said before is kept from everyone. If you need it to help him, ask here. A moderator decides.</p>
    <p>If he is in danger, don't wait for this. <a href="/help" data-sveltekit-reload>Open the help numbers</a>.</p>
    {#if data.about}
      <h2>The post by {data.about.handle}, as it is now</h2>
      <p class="box words">{data.about.body}</p>
      <form method="POST" class="fields">
        <input type="hidden" name="post" value={data.id} />
        <label>Why you need it (the moderator reads this)<textarea name="reason" rows="4" required maxlength={data.most}>{form?.reason ?? ''}</textarea></label>
        <p>Leave out what he told you in a session.</p>
        <button>Ask the moderators</button>
      </form>
    {:else if data.id}<p class="box">You can't ask about that post: you asked already, it is gone, or it was never changed.</p>
    {:else}<p>To ask, open a post that says "Edited" and press "Ask for the earlier versions".</p>{/if}

    <h2 id="asks">What you asked for</h2>
    {#if data.asks.length}<ul class="rows" aria-labelledby="asks">{#each data.asks as a (a.id)}<li data-ask={a.id} data-state={a.state}>
      <h3>A post by {a.handle}</h3>
      <p><b>{LINE[a.state]}</b> You asked {at(a.at)}.</p>
      {#if a.note}<p class="words">{a.note}</p>{/if}
      {#if a.state === 'sent' && a.until}<a class="back" href="/expert/edits/{a.id}">Read them, until {at(a.until)}</a>{/if}
    </li>{/each}</ul>{:else}<p>Nothing yet.</p>{/if}
  {/if}
  <a class="back" href="/expert/profile">Your profile</a>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .fields { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
  .fields label, textarea { display: block; width: 100%; box-sizing: border-box; }
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 14px 0; gap: 4px; overflow-wrap: anywhere; }
  p a { color: inherit; }
</style>
