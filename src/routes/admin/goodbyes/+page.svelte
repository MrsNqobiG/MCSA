<!-- F34: the staff side of N104. Who wrote it is not known here or anywhere. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const act = (what: string) => (data.pages > 1 ? `?pages=${data.pages}&/${what}` : `?/${what}`); // a no keeps the longer list open (F494)
</script>

<svelte:head><title>What men said when they left · Men's Conference SA</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
<main class="desk" data-screen-code="AD-GOODBYES">
  <h1>What men said when they left</h1>
  <p class="lede">We don't keep who wrote these. In a month when few men leave, the words or the month can still give a man away, so don't share them. Remove one when you have read it and acted on it.</p>
  {#if form?.message}<p role="status">{form.message}</p>{/if}
  {#if data.answers.length}
    <ul>{#each data.answers as a, i (a.id)}
      <li id="g-{a.id}"><p class="words">{a.words}</p><p class="lk-meta">{a.month}</p>
        <form method="POST" action={act('remove')}><input type="hidden" name="id" value={a.id}><button class="lk-btn ghost" aria-label="Remove answer {i + 1}">Remove</button></form></li>
    {/each}</ul>
    {#if data.next}<a class="back" href="/admin/goodbyes?pages={data.next}#g-{data.answers.at(-1)?.id}">Show older ones</a>{/if}
  {:else}<p>No answers yet.</p>{/if}
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  p { margin: 0; overflow-wrap: anywhere; }
  .words { white-space: pre-wrap; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 6px; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
