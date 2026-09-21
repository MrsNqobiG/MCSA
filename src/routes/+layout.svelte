<script lang="ts">
  import '../lib/generated/tokens.css';
  import '../app.css';
  import { page } from '$app/state';
  let { children } = $props();
  // follows the page's language when the page provides one (A0); plain English otherwise
  const needLabel = $derived((page.data?.t?.need as string | undefined) ?? 'I need help now');
</script>

<!--
  The always-on help path (NODE A8): a plain <a>, rendered server-side on every screen,
  above the navigation — works with JS disabled, ≥48dp target, ≤3 taps to the numbers.
-->
<div class="shell">
  <a class="help-now" href="/crisis" data-sveltekit-preload-data="off">{needLabel}</a>
  <main>{@render children()}</main>
</div>

<style>
  .shell {
    min-height: 100dvh;
    background: var(--paper);
    display: flex;
    flex-direction: column;
    max-width: 480px;
    margin-inline: auto;
  }
  .help-now {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 48px;
    margin: 10px 16px 0;
    border: 1.5px solid var(--ink);
    border-radius: 14px;
    background: var(--white);
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    text-decoration: none;
  }
  main {
    flex: 1;
    padding: 16px;
  }
</style>
