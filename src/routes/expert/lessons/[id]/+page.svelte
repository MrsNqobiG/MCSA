<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
  import { STATE } from '$lib/lesson-says';
  import type { Words } from '$lib/server/pro-lessons';
  let { data, form } = $props();
  const l = $derived(data.l), k = $derived((form && 'kept' in form && form.kept ? form.kept : l) as Words | null), writing = $derived(!!l?.mine && (l.status === 'draft' || l.status === 'returned'));
  const DID: Record<string, string> = { saved: 'Saved. Only you see it.', sent: 'Signed and sent. Another professional looks at it next.', back: 'You have it back. Men do not see it.' };
</script>

<!-- N120 writing a lesson, PR-37 the second look (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{l?.title ?? 'A lesson'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code={l && !l.mine ? 'PR-37' : 'N120'}>
  <h1>{l?.title ?? 'A lesson'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !l || !k}<p class="box" role="alert">This lesson could not be loaded. Open it again in a moment.</p>
  {:else if writing}
    <p data-state={l.status}>{STATE[l.status]}.</p>
    <LessonWords {l} words={false} />
    <form method="POST" action="?/save" class="fields">
      <input type="hidden" name="version" value={l.version} />
      <label>Name<input name="title" maxlength={data.most.title} required value={k.title} /></label>
      <label>The lesson<textarea name="body" rows="12" maxlength={data.most.body}>{k.body}</textarea></label>
      <p>Leave an empty line between parts. At most {data.most.body} letters. Never write about a man you have seen.</p>
      <label>Sources<textarea name="sources" rows="4" maxlength={data.most.sources}>{k.sources}</textarea></label>
      <p>One on each line. Men see them as you type them.</p>
      <fieldset><legend>Goals he can start a Plan from</legend>
        <p>Up to {data.most.goals}, if the lesson can be put to work. Say what, how much and by when. Leave them empty if not.</p>
        {#each Array.from({ length: data.most.goals }, (_, i) => i) as i (i)}<label>Goal {i + 1}<input name="goal" maxlength={data.most.goal} value={k.goals[i] ?? ''} /></label>{/each}</fieldset>
      <label class="tick"><input type="checkbox" name="sensitive" value="yes" checked={k.sensitive} /> Sensitive: it is about anger, alcohol or debt. A clinician must look at it too.</label>
      <button name="do" value="save" class="ghost">Save the draft</button>
      <label class="tick"><input type="checkbox" name="signed" value="yes" /> I wrote this, I may use the sources, and I sign it with my name here.</label>
      <button name="do" value="sign">Sign and send for a second look</button>
    </form>
    <form method="POST" action="?/drop" class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, delete this lesson for good.</label><button class="ghost">Delete this lesson</button></form>
  {:else if l.mine}
    <p data-state={l.status}>{STATE[l.status]}.</p>
    {#if l.sensitive && l.status === 'approved'}<p class="box">It is marked sensitive, so it waits for a clinician. The app has no way to record that yet.</p>{/if}
    <form method="POST" action="?/back" class="fields"><button class="ghost">{l.status === 'live' ? 'Take it off, to change it' : 'Take it back, to change it'}</button></form>
    <p>After a change it needs a new second look.</p>
    <LessonWords {l} />
  {:else}
    <p>Written by {l.author}. Read it as a man would, and check that the sources say what the lesson says.</p>
    <LessonWords {l} />
    <form method="POST" action="?/look" class="fields">
      <input type="hidden" name="version" value={l.version} />
      <label>Your note to {l.author}<textarea name="note" rows="4" maxlength={data.most.note}>{form && 'note' in form ? form.note : ''}</textarea></label>
      <p>Needed if you send it back. He sees your name and your note. Men see only that a second professional checked it.</p>
      <button name="do" value="yes">Approve</button><button name="do" value="back" class="ghost">Send back with the note</button>
    </form>
  {/if}
  <a class="back" href="/expert/lessons">My lessons</a>
</main>

<style>
  input:not([type='checkbox']), textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
