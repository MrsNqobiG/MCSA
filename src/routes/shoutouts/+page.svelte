<!-- G115 (docs/design/fire-2026-12-25): open; a shoutout he was given keeps its card (operator, 26 Dec). -->
<!-- N103 Shoutouts. F2 (22 Dec 2026): real, from GET /api/shoutouts. Private until HE shows one; no counts, no ranking. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { ConfirmDialog, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { whyNot, ago } from '$lib/post-client';
  import { loadShoutouts, removeShoutout, showShoutout, type Shoutout, type Shoutouts, type ShownOn } from '$lib/walls-client';

  const copy = CREWS_COMMUNITY.n103;
  const PLACES: [ShownOn, string, string][] = [
    ['private', 'Keep private', 'Only you can see it.'], ['profile', 'Show on my profile', 'It is on your profile now.'], ['wall', 'Show on the Wins wall', 'It is on the Wins wall now.']
  ];
  let got = $state<Shoutouts | null>(null);
  let busy = $state('');
  let reporting = $state(false);
  let removing = $state(false);
  let about = $state<{ id: string; handle: string } | null>(null);

  async function load() { got = null; got = await loadShoutouts(fetch); }
  onMount(() => { void load(); });

  async function show(s: Shoutout, on: ShownOn, done: string) {
    if (busy || s.shownOn === on) return;
    busy = s.id;
    const r = await showShoutout(fetch, s.id, on);
    busy = '';
    if (r.ok) { s.shownOn = on; toast(done, { kind: 'done' }); }
    else toast(whyNot('Nothing changed.', r.reason === 'not_found' ? 'error' : r.reason), { kind: 'error' });
  }
  async function remove() {
    if (!about || busy) return;
    const { id } = about;
    busy = id;
    const r = await removeShoutout(fetch, id);
    busy = '';
    if (r.ok || r.reason === 'not_found') {
      if (got?.state === 'ok') got = { ...got, received: got.received.filter((x) => x.id !== id), sent: got.sent.filter((x) => x.id !== id) };
      toast('Deleted.', { kind: 'done' });
    } else toast(whyNot('It was not deleted.', r.reason), { kind: 'error' });
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="shouts lk-open" data-screen-code="N103" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <HeavyOffer/>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      {#if got.received.length === 0}<EmptyState icon="star" text={copy.emptyText}/>{/if}
      <ul aria-label="Shoutouts you got">
        {#each got.received as s (s.id)}
          <li class="panel got" data-shoutout={s.id} data-shown-on={s.shownOn}>
            <p class="who">{s.from} · <time datetime={s.at}>{ago(s.at)}</time>{#if s.reason}{' · ' + s.reason}{/if}</p>
            <p class="body">“{s.line}”</p>
            <div class="chips" role="group" aria-label="Where {s.from}'s shoutout shows">
              {#each PLACES as [on, label, done] (on)}<button type="button" class="chip" aria-pressed={s.shownOn === on} onclick={() => show(s, on, done)}>{label}</button>{/each}
            </div>
            <div class="row">
              <button type="button" class="quiet" onclick={() => { about = { id: s.id, handle: s.from }; removing = true; }}>Delete</button>
              <button type="button" class="quiet" onclick={() => { about = { id: s.id, handle: s.from }; reporting = true; }}>Report</button>
            </div>
          </li>
        {/each}
      </ul>
      {#if got.people.length || got.anyone}<a class="lk-btn wide" href="/shoutouts/new">Send a shoutout</a>{/if}
      {#if got.sent.length}
        <h2>Shoutouts you sent</h2>
        <ul aria-label="Shoutouts you sent">
          {#each got.sent as s (s.id)}
            <li class="panel" data-sent={s.id}>
              <p class="who">To {s.to} · <time datetime={s.at}>{ago(s.at)}</time></p>
              <p class="body">“{s.line}”</p>
              <button type="button" class="quiet" onclick={() => { about = { id: s.id, handle: s.to }; removing = true; }}>Take it back</button>
            </li>
          {/each}
        </ul>
      {/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your shoutouts" retry={load}/>
    {/if}
    <a class="quiet" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>
{#if about}
  <ConfirmDialog bind:open={removing} title="Delete this shoutout?" description="It goes for both of you, and it can't be brought back." confirm="Delete" cancel="Keep it" onconfirm={remove}/>
  {#key about.id}<ReportSheet bind:open={reporting} kind="shoutout" ref={about.id} targetHandle={about.handle}/>{/key}
{/if}
<Toaster/>

<style>
  .shouts, ul { display: flex; flex-direction: column; gap: var(--rel-md); }
  ul { list-style: none; margin: 0; padding: 0; }
  ul:empty { display: none; }
  h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; color: var(--t-text); overflow-wrap: anywhere; }
  .got { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); border-top: 0; }
  .got .body { font: 500 min(calc(34px * var(--lk-a)), 12vw) / 1.1 var(--lk-display); font-synthesis: none; text-wrap: balance; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  /* L1513: where it shows is three rows, one marked: a ring, filled for the one that holds now */
  .chips { display: flex; flex-direction: column; margin-top: 6px; }
  .chip { min-height: 48px; padding: 8px 0; border: 0; border-top: 1px solid var(--lk-hair); background: none; display: flex; align-items: center; gap: 12px; color: var(--t-text); font: 600 calc(15px * var(--lk-a)) / 1.25 "DM Sans", system-ui, sans-serif; text-align: left; cursor: pointer; }
  .chip::before { content: ''; width: 20px; height: 20px; flex: none; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--t-muted); }
  .chip[aria-pressed='true'] { font-weight: 700; }
  .chip[aria-pressed='true']::before { box-shadow: inset 0 0 0 6px var(--w-ember-text); }
  .got .chips + .row { border-top: 1px solid var(--lk-hair); }
  .row { justify-content: space-between; }
  .quiet { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; cursor: pointer; }
</style>
