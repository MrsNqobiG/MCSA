<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const id = $derived(form?.id ?? data.ask?.id);
</script>

<!-- HP-06 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ ⟦LAWYER-UNSIGNED⟧. The question is the operator's (19 Oct). -->
<svelte:head><title>A question for you</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="HP-06">
  <h1>A question for you</h1>
  {#if id}<a class="back" href="#question">Go to the question</a>{/if}
  <PlainNumbersBlock heading="Need help right now? Call." showCopy={false} />
  <div id="question"></div>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This could not be loaded. Please try this page again.</p>{/if}

  {#if !data.signedIn}
    <p>Sign in to see it. The numbers above need no account.</p>
    <a class="back" href="/signin">Sign in</a>
  {:else if id}
    {#if form?.said}
      <p class="box" role="status">Okay, not now. Nobody will write to you about this. The numbers above are always there.</p>
      <p>If you change your mind, you can still say yes.</p>
    {:else}<h2>{data.ask?.question ?? 'Try your answer again'}</h2>{/if}
    <p>{data.words.whatYesMeans}</p>
    <form method="POST" action="?/answer#question" class="row">
      <input type="hidden" name="id" value={id} />
      <button name="answer" value="yes" class={form?.said ? 'ghost' : ''}>{data.words.yes}</button>
      {#if !form?.said}<button name="answer" value="no" class="ghost">{data.words.no}</button>{/if}
    </form>
  {:else if !data.down}
    <p>There is no question waiting for you.</p>
  {/if}
  <AppLink />
</main>
