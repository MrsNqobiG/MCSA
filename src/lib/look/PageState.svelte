<!-- F1: the four states a page has before its data is there, said the same way everywhere: waiting, signed out, not found,
     and "couldn't get it" with a way to try again. Always a sentence and one next step; never an empty page. -->
<script lang="ts">
  import { page } from '$app/state';
  let { state: st, what, retry, gone = `We can't find ${what}.` }: {
    state: 'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'; what: string; retry: () => void; gone?: string;
  } = $props();
  // F154: the same words for everybody. The phone may know that somebody was signed in here, but whoever holds it now may be
  // another man, so the page never says so. Whoever it was finds the reason one tap away (N6).
  // F211 (X-05): connected, but nothing gets through. Said while he waits; the page itself gives up after its own time limit.
  let slow = $state(false);
  $effect(() => { if (st !== 'loading') return; const t = setTimeout(() => { slow = true; }, 5000); return () => { clearTimeout(t); slow = false; }; });
  const why = $derived(`/session-expired?reason=ended&next=${encodeURIComponent(page.url.pathname)}`);
</script>

<div class="page-state" role="status" aria-live="polite" data-page-state={st}>
  {#if st === 'loading'}<p>Getting {what}…</p>{#if slow}<p>Your connection is slow or stuck. We're still trying. Help opens without it.</p>{/if}
  {:else if st === 'signed_out'}<p>Sign in to see {what}. Help never needs an account.</p>
  {:else if st === 'not_found'}<p>{gone}</p>
  {:else if st === 'error'}<p>Couldn't get {what} just now. Check your signal and try again.</p>{/if}
</div>
{#if st === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a><a class="why" href={why}>Were you signed in here before?</a>{/if}
{#if st === 'error'}<button type="button" class="lk-btn wide" onclick={retry}>Try again</button>{/if}

<style>
  .page-state p { margin: 0; }
  .why { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
