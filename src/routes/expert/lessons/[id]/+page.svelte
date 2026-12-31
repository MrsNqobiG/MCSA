<script lang="ts">
  import { untrack } from 'svelte';
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import KeptForm from '$lib/KeptForm.svelte';
  import { enhance } from '$lib/enhance';
  import LessonForm from '$lib/LessonForm.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
  import LessonNumbers from '$lib/LessonNumbers.svelte';
  import { SENSITIVE, STATE } from '$lib/lesson-says';
  import type { Words } from '$lib/server/pro-lessons';
  let { data, form } = $props();
  let keeper = $state<KeptForm>(); // F503
  let note = $state(untrack(() => (form && 'note' in form ? form.note ?? '' : ''))); // bound, so what he typed before this code was here stays
  const l = $derived(data.l), k = $derived((form && 'kept' in form && form.kept ? form.kept : l) as Words | null), writing = $derived(!!l?.mine && (l.status === 'draft' || l.status === 'returned'));
  const DID: Record<string, string> = { saved: 'Saved. Only you see it.', sent: 'Signed and sent. Another professional looks at it next.', back: 'You have it back. Men do not see it.' };
</script>

<!-- N120 writing a lesson, PR-37 the second look (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). -->
<svelte:head><title>{l?.title ?? 'A lesson'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code={l && !l.mine ? 'PR-37' : 'N120'}>
  <h1>{l?.title ?? 'A lesson'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !l || !k}<p class="box" role="alert">This lesson could not be loaded. Open it again in a moment.</p>
  {:else if writing}
    <p data-state={l.status}>{STATE[l.status]}.</p>
    <LessonWords {l} words={false} />
    <form method="POST" action="?/save" use:enhance={(i) => keeper?.send(i)} class="fields">{#key l.id}<KeptForm bind:this={keeper} form="lesson:{l.id}" version={l.version} />{/key}<LessonForm {l} {k} most={data.most} /></form>
    <form method="POST" action="?/drop" use:enhance={(i) => keeper?.send(i)} class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, delete this lesson for good.</label><button class="ghost">Delete this lesson</button></form>
  {:else if l.mine}
    <p data-state={l.status}>{STATE[l.status]}.</p>
    {#if l.sensitive && l.status === 'approved'}<p class="box">It is marked sensitive, so it waits for a clinician. The app has no way to record that yet.</p>{/if}
    <form method="POST" action="?/back" use:enhance class="fields"><button class="ghost">{l.status === 'live' ? 'Take it off, to change it' : 'Take it back, to change it'}</button></form>
    <p>After a change it needs a new second look.</p>
    <LessonWords {l} />
  {:else}
    <p>{l.partner ? `From ${l.partner}, a community partner and not a health professional.${l.typed ? ' The team typed it in.' : ''}` : `Written by ${l.author}.`} Read it as a man would, and check that the sources say what the lesson says.</p>
    <LessonWords {l} />
    <form method="POST" action="?/look" use:enhance class="fields">
      <input type="hidden" name="version" value={l.version} />
      <label>Your note to {l.typed ? 'the team' : l.author}<textarea name="note" rows="4" maxlength={data.most.note} bind:value={note}></textarea></label>
      <p>Needed if you send it back. {l.typed ? 'The admins see' : l.partner ? 'The partner sees' : 'He sees'} your name and your note. Men see only that a {l.partner ? '' : 'second '}professional checked it.</p>
      <LessonNumbers numbers={l.numbers} />
      {#if !l.sensitive}<label class="tick"><input type="checkbox" name="sensitive" value="yes" /> It is about {SENSITIVE}. A clinician must look at it too. You can’t take this tick off later.</label>{/if}
      <button name="do" value="yes">Approve</button><button name="do" value="back" class="ghost">Send back with the note</button>
    </form>
  {/if}
  <a class="back" href="/expert/lessons">My lessons</a>
</main>

<style>
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
