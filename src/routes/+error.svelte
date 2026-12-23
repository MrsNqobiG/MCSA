<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  // GC1 (idea from Gemini batch 22, rewritten): the help numbers on every error page, so a broken page never stands
  // between a man and them. Gemini's heading claimed a check that has not happened and showed internal codes; neither is kept.
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let still = $state(false);
  const down = $derived(page.status > 499);
  const said = $derived(page.error?.message);
  const line = $derived(still ? 'Still no answer.' : said === 'Not Found' ? '' : said === 'Internal Error' ? 'It may be your signal, or our side. If you just sent something, check that it arrived.' : said);
  // F52: it asks first. A reload with no signal would swap this page for the bare help card, which has no way back.
  function again(e: Event) {
    e.preventDefault();
    still = false;
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(6000) }).then(() => location.reload(), () => { still = true; });
  }
</script>

<svelte:head><title>Something went wrong</title></svelte:head>

<HelpLink />
<!-- X-15: a link that leads nowhere. A page that knows more ("He may have cancelled it") says that under it. No signal needed. -->
<main class="err" data-screen-code="X-15">
  <h1>{page.status === 404 ? "We couldn't find that page." : down ? "This page didn't load." : page.status}</h1>
  <p role="status">{line}</p>
  {#if down}<a href={page.url.href} data-sveltekit-reload onclick={again}>Try again</a><br>{/if}
  <a href="/" data-sveltekit-reload>Go home</a>
  <div class="nums"><PlainNumbersBlock heading="Need help right now?" showCopy={false}/></div>
</main>

<style>
  .err { max-width: 480px; margin-inline: auto; padding: 24px 16px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  p { color: var(--muted); margin: 0 0 16px; }
  a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; }
  .nums { margin-top: 24px; }
</style>
