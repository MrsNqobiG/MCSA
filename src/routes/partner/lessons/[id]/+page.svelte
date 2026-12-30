<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import KeptForm from '$lib/KeptForm.svelte';
  import { enhance } from '$lib/enhance';
  import LessonForm from '$lib/LessonForm.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
  import { STATE } from '$lib/lesson-says';
  import type { Words } from '$lib/server/pro-lessons';
  let { data, form } = $props();
  let keeper = $state<KeptForm>(); // F503
  const l = $derived(data.l), k = $derived((form && 'kept' in form && form.kept ? form.kept : l) as Words | null), writing = $derived(l?.status === 'draft' || l?.status === 'returned');
  const DID: Record<string, string> = { saved: 'Saved. Only you see it.', sent: 'Signed and sent. A professional looks at it next.', back: 'You have it back. Men do not see it.' };
</script>

<!-- CP-04 A partner's own lesson (F268). ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>{l?.title ?? 'A lesson'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="CP-04">
  <h1>{l?.title ?? 'A lesson'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !l || !k}<p class="box" role="alert">This lesson could not be loaded. Open it again in a moment.</p>
  {:else}
    <p data-state={l.status}>{STATE[l.status]}.</p>
    {#if writing}
      <p>Men see it with your name and “Not a health professional”. A lesson is never a treatment.</p>
      <LessonWords {l} words={false} />
      <form method="POST" action="?/save" use:enhance={(i) => keeper?.send(i)} class="fields">{#key l.id}<KeptForm bind:this={keeper} form="lesson:{l.id}" version={l.version} />{/key}<LessonForm {l} {k} most={data.most} /></form>
      <form method="POST" action="?/drop" use:enhance={(i) => keeper?.send(i)} class="fields"><label class="tick"><input type="checkbox" name="sure" value="yes" required /> Yes, delete this lesson for good.</label><button class="ghost">Delete this lesson</button></form>
    {:else}
      <form method="POST" action="?/back" use:enhance class="fields"><button class="ghost">{l.status === 'live' ? 'Take it off, to change it' : 'Take it back, to change it'}</button></form>
      <p>After a change a professional must look at it again.</p>
      <LessonWords {l} />
    {/if}
  {/if}
  <a class="back" href="/partner">My partner page</a>
</main>
