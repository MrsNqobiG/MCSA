<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N6 Signed out: it ran out, or it was ended elsewhere (Gemini batch 04 part 3, reviewed 19 Dec 2026; joined to the app with L1104).
     A page that can't open without him sends him here (look/PageState.svelte). ?next= is checked (no open redirect). What he has not
     sent is counted, never named: anyone may be holding the phone. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { buildSignInReturnHref, resolveSessionExpiredReason } from '$lib/welcome-recovery.js';

  let { data } = $props();
  const copy = ONBOARDING_P2.n6;
  let waits = $state<{ lines: string[]; home: boolean }>({ lines: [], home: false });
  const info = $derived(resolveSessionExpiredReason(data.reason));
  const signInHref = $derived(buildSignInReturnHref(waits.home ? null : page.url.searchParams.get('next')));
  onMount(() => { void import('$lib/waiting-list').then((m) => m.countKept()).then((w) => { waits = w; }).catch(() => {}); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="expired lk-open" data-screen-code="N6" data-reason={info.reason}>
    <h1>{copy.title}</h1>

    <section class="panel" role="status" aria-live="polite">
      <div class="ico" aria-hidden="true"><Icon name="clock" size={24}/></div>
      <p class="reason">{info.message}</p>
      <p class="meta">{copy.safeDataNote}</p>
    </section>

    {#if waits.lines.length}
      <section class="panel" data-waits>
        <h2>{copy.waitsTitle}</h2>
        <ul>{#each waits.lines as w (w)}<li>{w}</li>{/each}</ul>
        <p class="meta">{copy.waitsNote}</p>
      </section>
    {/if}

    <nav class="acts" aria-label="Sign in or get help">
      <a class="lk-btn wide" href={signInHref} data-action="n6.signin">{copy.signInLabel}</a>
      <a class="lk-btn ghost wide" href="/recover">{copy.recoverLabel}</a>
      <a class="lk-btn ghost wide" href="/help" data-sveltekit-reload>{copy.helpLabel}</a>
    </nav>
  </main>
</LookPage>

<style>
  .expired { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .ico { color: var(--t-accent); }
  .reason { margin: 0; font: 500 calc(30px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-text); }
  .meta { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  h2 { margin: 0; font-size: calc(16px * var(--lk-a)); }
  ul { margin: 0; padding-left: 20px; font-size: calc(15px * var(--lk-a)); line-height: 1.6; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
