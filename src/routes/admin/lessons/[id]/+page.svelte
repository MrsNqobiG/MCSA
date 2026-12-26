<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LessonWords from '$lib/LessonWords.svelte';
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
        {#if !l.sensitive}<button name="do" value="yes">Publish</button>{/if}<button name="do" value="back" class="ghost">Send back with the note</button>
      </form>
    {:else if !l.partner}<p>It is live. Only its author can take it off.</p>{/if}
    {#if l.partner}<a class="back" href="/admin/lessons/partner/{l.id}">Take it back, to change it</a>{/if}
  {/if}
  <a class="back" href="/admin/lessons">Lessons to publish</a>
</main>

<style>textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; }</style>
