<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LessonForm from '$lib/LessonForm.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
  import { STATE } from '$lib/lesson-says';
  import type { Words } from '$lib/server/pro-lessons';
  let { data, form } = $props();
  const l = $derived(data.l), k = $derived((form && 'kept' in form && form.kept ? form.kept : l) as Words | null), writing = $derived(l?.status === 'draft' || l?.status === 'returned');
  const DID: Record<string, string> = { saved: 'Saved. Only admins see it.', sent: 'Sent. A professional looks at it next.', back: 'It is a draft again. Men do not see it.' };
</script>

<!-- CP-04 One partner's lesson (F251). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{l?.title ?? "A partner's lesson"}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="CP-04">
  <h1>{l?.title ?? "A partner's lesson"}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !l || !k}<p class="box" role="alert">This lesson could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>From {l.partner}, a community partner and not a health professional.</p>
    <p data-state={l.status}>{l.status === 'approved' ? 'A professional said yes. You can publish it' : STATE[l.status]}.</p>
    {#if writing}<LessonWords {l} words={false} />
    <form method="POST" action="?/save" class="fields"><LessonForm {l} {k} most={data.most} /></form>
    <form method="POST" action="?/drop" class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, delete this lesson for good.</label><button class="ghost">Delete this lesson</button></form>
    {:else}
      {#if l.status === 'approved'}<a class="back" href="/admin/lessons/{l.id}">Publish it, or send it back</a>{/if}
      {#if l.status === 'live'}<a class="back" href="/admin/lessons/{l.id}">Take it down, to change it</a>
      {:else}<form method="POST" action="?/back" class="fields"><button class="ghost">Take it back, to change it</button></form>{/if}
      <p>After a change a professional must look at it again.</p>
      <LessonWords {l} />
    {/if}
  {/if}
  <a class="back" href="/admin/lessons">Lessons to publish</a>
</main>
