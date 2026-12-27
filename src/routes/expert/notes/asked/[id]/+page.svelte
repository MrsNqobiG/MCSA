<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import NoteView from '$lib/NoteView.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const a = $derived(data.ask), note = $derived(form && 'note' in form ? form.note : undefined), words = $derived(form && 'words' in form ? String(form.words ?? '') : '');
</script>

<!-- PR-29 His request for his notes, PR-30 Correction request (F352). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Server-only (csr = false). -->
<svelte:head><title>A man asked about his notes</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code={a?.kind === 'fix' ? 'PR-30' : 'PR-29'}>
  <h1>{a?.kind === 'fix' ? 'He says a note is wrong' : a ? 'He asked for his notes' : 'His notes'}</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.done}<p class="box" role="status">Done. He is told that there is an answer.</p>
  {:else if a}
    <p>{a.handle} asked on {WHEN.format(a.askedAt)}. When an answer is due isn't set yet: a lawyer decides that. Don't let him wait.</p>
    {#if a.kind === 'copy'}
      <p>He gets every signed note you wrote about him:</p>
      <ul class="plain">{#each a.notes as n (n.booking)}<li>{#if a.open}<a class="back" href="/expert/notes/{n.booking}">Session of {WHEN.format(n.at)}: read it first</a>{:else}Session of {WHEN.format(n.at)}{/if}</li>{/each}</ul>
      {#if a.drafts}<p class="box">{a.drafts === 1 ? 'One note is' : `${a.drafts} notes are`} still a draft. He doesn't get a draft. Sign it first if he should.</p>{/if}
      {#if !a.open}<p>He took his yes back, so you can't open them here any more. You can still give them to him.</p>{/if}
      <form method="POST" action="?/give"><p>This can't be undone. If you think he shouldn't read something, talk to a lawyer or your council before you answer.</p><button>Give him his notes</button></form>
    {:else}
      {#if note && form && 'said' in form}
        <h2>What he says is wrong</h2><p class="msg">{form.said}</p>
        <h2>Your note</h2><NoteView {note} />
      {:else if a.open}<form method="POST" action="?/open"><p>Opening it is written down, and he can see that you did.</p><button class="ghost">Open what he wrote, and the note</button></form>
      {:else}<p class="box">He took his yes back, so you can't open this any more. You can still answer him.</p>{/if}
      <form method="POST" action="?/answer" class="fields">
        <h2>Your answer</h2>
        <fieldset><legend>What do you do?</legend>
          <label class="tick"><input type="radio" name="how" value="amended" required /> Correct it. What I write below is added to the note.</label>
          <label class="tick"><input type="radio" name="how" value="kept" /> Keep it. His words stay beside the note from now on, and so does my reason below.</label></fieldset>
        <label for="words">The correction, or your reason. He reads this.</label><textarea id="words" name="words" rows="4" maxlength={data.most} required>{words}</textarea>
        <button>Send the answer</button>
      </form>
    {/if}
  {/if}
  <a class="back" href="/expert/notes">All session notes</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
