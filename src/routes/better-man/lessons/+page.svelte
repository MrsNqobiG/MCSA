<!-- L1 (F245): lessons a professional wrote, another one checked, and an admin published. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Lessons by professionals · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="less" data-screen-code="L1">
  <h1>Lessons by professionals</h1>
  <p class="lede">Each one is written by a professional a person checked, and read by a second one before you see it. Free.</p>
  {#if data.down}<p role="alert">The lessons could not be loaded. Check your signal and open this page again.</p>
  {:else if data.list.length}<ul>{#each data.list as l (l.id)}<li><a href="/better-man/lessons/{l.id}"><b>{l.title}</b><span>{l.minutes} min · {l.by}</span></a></li>{/each}</ul>
  {:else}<p>No lesson is up yet. They come here as professionals write them.</p>{/if}
  <p class="links"><a href="/better-man/courses">Courses</a><a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .less { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, p { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { border-bottom: 1px solid var(--t-line); }
  li a { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-height: 56px; padding: 10px 0; color: var(--t-ink); text-decoration: none; overflow-wrap: anywhere; }
  li span { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .links { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
