<!-- F1: the four states a page has before its data is there, said the same way everywhere: waiting, signed out, not found,
     and "couldn't get it" with a way to try again. Always a sentence and one next step; never an empty page. -->
<script lang="ts">
  import { goto } from '$app/navigation';
  let { state: st, what, retry, gone = `We can't find ${what}.` }: {
    state: 'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'; what: string; retry: () => void; gone?: string;
  } = $props();
  // N6: he was signed in here and it has ended. The page is empty without him, so he is told why, and comes back here after.
  $effect(() => { if (st === 'signed_out') void import('$lib/sign-in-again.js').then((m) => { const to = m.endedHref(); if (to && st === 'signed_out') void goto(to, { replaceState: true }); }).catch(() => {}); });
</script>

<div class="page-state" role="status" aria-live="polite" data-page-state={st}>
  {#if st === 'loading'}<p>Getting {what}…</p>
  {:else if st === 'signed_out'}<p>Sign in to see {what}. Help never needs an account.</p>
  {:else if st === 'not_found'}<p>{gone}</p>
  {:else if st === 'error'}<p>Couldn't get {what} just now. Check your signal and try again.</p>{/if}
</div>
{#if st === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}
{#if st === 'error'}<button type="button" class="lk-btn wide" onclick={retry}>Try again</button>{/if}

<style>
  .page-state p { margin: 0; }
</style>
