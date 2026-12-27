<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const back = $derived(form as { id?: string; words?: string; message?: string; sent?: boolean } | null);
</script>

<!-- F358 (PR-44) The team asks how it goes. ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>The team asks how it goes</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-44">
  <h1>The team asks how it goes</h1>
  {#if back?.message}<p class="box" role="alert">{back.message}</p>{:else if back?.sent}<p class="box" role="status">Sent. The team has your answer.</p>{/if}
  <p>When an admin wants to know how your work here goes, you read it on this page. It changes nothing: you stay checked, and your sessions stay yours.</p>
  {#if !data.list}<p class="box" role="alert">This could not be loaded. {back?.words ? 'Your words are below.' : 'Open the page again in a moment.'}</p>{#if back?.words}<label class="fields">What you wrote<textarea rows="6" readonly>{back.words}</textarea></label>{/if}
  {:else if !data.list.length}<p>Nobody has asked you anything.</p>
  {:else}
    {#each data.list as q (q.id)}
      <section data-ask={q.answer === null ? 'open' : 'answered'}>
        <h2>From {q.by ?? 'somebody who has left'}, {WHEN.format(q.askedAt)}</h2>
        <p class="msg">{q.ask}</p>
        {#if q.answer !== null}<h3>What you answered</h3><p class="msg">{q.answer}</p>
        {:else}
          <form method="POST" class="fields"><input type="hidden" name="id" value={q.id} /><label for="a-{q.id}">Your answer</label><p id="h-{q.id}">Admins read it. Don't name a man you saw. You answer once.</p>
            <textarea id="a-{q.id}" name="words" rows="6" required maxlength={data.most} aria-describedby="h-{q.id}">{back?.id === q.id ? (back.words ?? '') : ''}</textarea><button>Send my answer</button></form>
        {/if}
      </section>
    {/each}
  {/if}
  <p>Is it too much right now? You can <a href="/expert/pause">take a break</a>.</p>
  <a class="back" href="/expert/thanks">Thanks and your numbers</a>
</main>

<style>
  section { border-top: 1px solid var(--line); padding-top: 12px; display: flex; flex-direction: column; gap: 10px; }
  p a { color: var(--ink); }
</style>
