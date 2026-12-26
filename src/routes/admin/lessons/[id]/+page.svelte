<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
  import LessonNumbers from '$lib/LessonNumbers.svelte';
  import { SENSITIVE } from '$lib/lesson-says';
  let { data, form } = $props();
  const l = $derived(data.l);
</script>

<!-- AD-10 One lesson to publish (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{l?.title ?? 'A lesson'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="AD-10">
  <h1>{l?.title ?? 'A lesson'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !l}<p class="box" role="alert">This lesson could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>{l.partner ? `From ${l.partner}, a community partner and not a health professional.` : `Written by ${l.author}.`}</p>
    <LessonWords {l} />
    {#if l.status === 'approved'}
      <form method="POST" class="fields">
        <input type="hidden" name="version" value={l.version} />
        <label>{l.partner ? 'Your note, for the other admins' : `Your note to ${l.author}`}<textarea name="note" rows="4" maxlength={data.most}>{form?.note ?? ''}</textarea></label>
        <p>Needed if you send it back.</p>
        {#if !l.sensitive}<LessonNumbers numbers={l.numbers} /><button name="do" value="yes">Publish</button>{/if}<button name="do" value="back" class="ghost">Send back with the note</button>
        {#if !l.marked}<p>Is it about {SENSITIVE}? Then a clinician must look at it first. Nobody can take this mark off in the app yet.</p><button name="do" value="mark" class="ghost">Mark it sensitive</button>{/if}
      </form>
    {:else if l.status === 'live'}
      <h2>Take it down</h2>
      <p>Men stop seeing it at once. It needs a professional’s yes and an admin’s yes again to come back.</p>
      <form method="POST" class="fields">
        <input type="hidden" name="version" value={l.version} />
        <label>{l.partner ? 'Why, for the other admins' : `Why, for ${l.author}`}<textarea name="note" rows="4" required maxlength={data.most}>{form?.note ?? ''}</textarea></label>
        {#if !l.sensitive}<label class="tick"><input type="checkbox" name="sensitive" value="yes" /> It is about {SENSITIVE}. A clinician must look at it too.</label>{/if}
        <button name="do" value="down">Take it down</button>
      </form>{/if}
    {#if l.partner && l.status !== 'live'}<a class="back" href="/admin/lessons/partner/{l.id}">Take it back, to change it</a>{/if}
  {/if}
  <a class="back" href="/admin/lessons">Lessons to publish</a>
</main>

<style>
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
