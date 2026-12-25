<!-- F1: the four states a page has before its data is there, said the same way everywhere: waiting, signed out, not found,
     and "couldn't get it" with a way to try again. Always a sentence and one next step; never an empty page. -->
<script lang="ts">
  import { page } from '$app/state';
  import { wasSignedIn } from '$lib/was-signed-in.js';
  let { state: st, what, retry, gone = `We can't find ${what}.` }: {
    state: 'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'; what: string; retry: () => void; gone?: string;
  } = $props();
  // F123 (N6): was he signed in on this phone? The tag the phone keeps while he is signed in says so (never his handle).
  // Then "signed out" means his sign-in ended, and he is told that and sent to "You're signed out".
  let ended = $state(false);
  $effect(() => {
    if (st !== 'signed_out') return;
    void wasSignedIn().then((yes) => { ended = yes; });
  });
  const next = $derived(ended ? `/session-expired?reason=ended&next=${encodeURIComponent(page.url.pathname)}` : '/signin');
</script>

<div class="page-state" role="status" aria-live="polite" data-page-state={st}>
  {#if st === 'loading'}<p>Getting {what}…</p>
  {:else if st === 'signed_out'}<p>{ended ? `Your sign-in on this phone has ended. Sign in again to see ${what}.` : `Sign in to see ${what}.`} Help never needs an account.</p>
  {:else if st === 'not_found'}<p>{gone}</p>
  {:else if st === 'error'}<p>Couldn't get {what} just now. Check your signal and try again.</p>{/if}
</div>
{#if st === 'signed_out'}<a class="lk-btn wide" href={next}>{ended ? 'Sign in again' : 'Sign in'}</a>{/if}
{#if st === 'error'}<button type="button" class="lk-btn wide" onclick={retry}>Try again</button>{/if}

<style>
  .page-state p { margin: 0; }
</style>
