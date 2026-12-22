<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  // GC1 (idea from Gemini batch 22, rewritten): the help numbers on every error page, so a broken page never stands
  // between a man and them. Gemini's heading claimed a check that has not happened and showed internal codes; neither is kept.
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
</script>

<svelte:head><title>Something went wrong</title></svelte:head>

<HelpLink />
<main class="err">
  <h1>{page.status}</h1>
  <p>{page.error?.message ?? 'Something went wrong.'}</p>
  <a href="/">Back to the start</a>
  <div class="nums"><PlainNumbersBlock heading="Need help right now?" showCopy={false}/></div>
</main>

<style>
  .err { max-width: 480px; margin-inline: auto; padding: 24px 16px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  p { color: var(--muted); margin: 0 0 16px; }
  a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; }
  .nums { margin-top: 24px; }
</style>
