<!-- N101 Milestone card + share. F3 (22 Dec 2026): real; it opens only for a milestone he reached. The Wins wall and crew shares open
     Post a win or his crew with the words filled in, so he sees them before anyone does. Outside MCSA: no handle, no link, no tracking (H13). G107 (docs/design/fire-2026-12-25): open; the milestone itself keeps its card. Only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { buildMilestoneShareText } from '$lib/do-over-milestones.js';
  import { loadMine, longDay } from '$lib/progress-client';
  import { loadMine as loadCrews } from '$lib/crews-client';

  const copy = ONBOARDING_P2.n101;
  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  async function load() { got = null; got = await loadMine(fetch); }
  let crews = $state<{ id: string; name: string }[]>([]), noCrews = $state(false);
  onMount(() => { void load(); void loadCrews(fetch).then((r) => { if (r.state === 'ok') crews = r.crews; else noCrews = r.state === 'error'; }); });
  const m = $derived(got?.state === 'ok' ? got.milestones.find((x) => x.id === page.params.id) : undefined);

  async function outside() {
    if (!m) return;
    const text = buildMilestoneShareText(m);
    if (navigator.share) {
      // F130 (from G71): he is told what really happened, also when he closes the share list
      try { await navigator.share({ text }); toast('Shared from your phone. MCSA posted nothing.', { kind: 'done' }); }
      catch (e) { toast((e as Error).name === 'AbortError' ? 'Nothing was shared.' : "Your phone couldn't open its share list. Nothing was shared.", { kind: (e as Error).name === 'AbortError' ? 'info' : 'error' }); }
      return;
    }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it wherever you like. MCSA posted nothing.', { kind: 'done' }); }
    catch { toast("Your phone didn't allow copying. Nothing was shared.", { kind: 'error' }); }
  }
</script>

<svelte:head><title>{m?.title ?? copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="N101" data-state={got?.state === 'ok' && !m ? 'not_found' : got?.state ?? 'loading'}>
    {#if m}
      <section class="card">
        <span class="badge" aria-hidden="true"><Icon name="star" size={28}/></span>
        <h1>{m.title}</h1>
        <p class="line">{m.line}</p>
        <p class="meta">{longDay(m.on)}</p>
      </section>
      <section class="share" aria-labelledby="n101-share">
        <h2 id="n101-share">{copy.shareHeading}</h2>
        <p class="meta">{copy.shareLead}</p>
        <button type="button" class="lk-btn wide" data-action="n101.wins" onclick={() => goto('/wins/new', { state: { winText: `${m.title}. ${m.line}` } })}>Share on the Wins wall</button>
        {#each crews as c (c.id)}<button type="button" class="lk-btn ghost wide" data-action="n101.crew" onclick={() => goto(`/crews/${encodeURIComponent(c.id)}`, { state: { crewText: `${m.title}. ${m.line}` } })}>Share with {c.name}</button>{/each}
        {#if noCrews}<p class="meta">Your crews didn't load, so sharing with them isn't here right now. Open this page again to try.</p>{/if}
        <button type="button" class="lk-btn ghost wide" data-action="n101.outside" onclick={outside}>Share outside MCSA</button>
      </section>
    {:else}
      <h1>{copy.title}</h1>
      <PageState state={got?.state === 'ok' ? 'not_found' : got?.state ?? 'loading'} what="this milestone" gone="You haven't reached this one yet." retry={load}/>
    {/if}
    <a class="quiet" href="/profile/milestones">My milestones</a>
  </main>
</LookPage>
<Toaster/>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  section { display: flex; flex-direction: column; gap: 12px; }
  .card { margin-top: 20px; padding: 28px 18px 24px; align-items: center; text-align: center; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); } /* a thing he was given keeps its card (operator, 26 Dec) */
  .card h1 { margin: 0; font-size: min(calc(46px * var(--lk-a)), 16vw); line-height: 1; overflow-wrap: anywhere; text-wrap: balance; }
  .share { padding-top: 8px; }
  .badge { width: 64px; height: 64px; display: grid; place-items: center; border-radius: 50%; background: var(--t-wash); color: var(--w-ember-text); }
  .line { margin: 0; font-size: calc(18px * var(--lk-a)); line-height: 1.45; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
</style>
