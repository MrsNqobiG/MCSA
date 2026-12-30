<!-- G115 (docs/design/fire-2026-12-25): open; a shoutout he was given keeps its card (operator, 26 Dec). -->
<!-- N103 Shoutouts. F2 (22 Dec 2026): real, from GET /api/shoutouts. Private until HE shows one; no counts, no ranking. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { ConfirmDialog, Toaster, toast } from '$lib/look/kit/index.js';
  import WORDS from '../../../config/wall-words.v0.json';
  import { whyNot, ago } from '$lib/post-client';
  import { loadShoutouts, removeShoutout, showShoutout, type Shoutout, type Shoutouts, type ShownOn } from '$lib/walls-client';

  const copy = WORDS.n103;
  const PLACES: [ShownOn, string, string][] = [
    ['private', 'Keep private', 'Only you can see it.'], ['profile', 'Show on my profile', 'It is on your profile now.'], ['wall', 'Show on the Wins wall', 'It is on the Wins wall now.']
  ];
  let got = $state<Shoutouts | null>(null);
  let busy = $state('');
  let reporting = $state(false);
  let removing = $state(false);
  let about = $state<{ id: string; handle: string } | null>(null);

  let pages = 1;
  async function load() { got = null; got = await loadShoutouts(fetch, pages); }
  /** F487: one page further back in both lists. What was there stays. */
  async function older(list: 'got' | 'sent') {
    if (busy || got?.state !== 'ok') return;
    const had = got[list === 'got' ? 'received' : 'sent'].length;
    busy = list;
    const r = await loadShoutouts(fetch, pages + 1);
    busy = '';
    if (r.state !== 'ok') { toast("Couldn't get older ones. Try again.", { kind: 'error' }); return; }
    pages++; got = r; await tick();
    document.querySelectorAll<HTMLElement>(list === 'got' ? '[data-shoutout]' : '[data-sent]')[had]?.focus();
  }
  onMount(() => { void load(); });

  async function show(s: Shoutout, on: ShownOn, done: string, undoing = false) {
    if (busy || s.shownOn === on) return;
    const was = s.shownOn;
    busy = s.id;
    const r = await showShoutout(fetch, s.id, on);
    busy = '';
    if (r.ok) { s.shownOn = on; if (undoing) toast(`Undone. ${done}`, { kind: 'done' }); else toast(done, { kind: 'done', action: { label: 'Undo', run: () => void show(s, was, PLACES.find((p) => p[0] === was)?.[2] ?? '', true) } }); } // F217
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
          <li class="panel got" tabindex="-1" data-shoutout={s.id} data-shown-on={s.shownOn}>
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
      {#if got.older.received}<button type="button" class="lk-btn ghost wide" aria-disabled={busy === 'got'} onclick={() => older('got')}>{busy === 'got' ? 'Getting more…' : 'Show older shoutouts'}</button>{/if}
      {#if got.people.length || got.anyone}<a class="lk-btn wide" href="/shoutouts/new">Send a shoutout</a>{/if}
      {#if got.sent.length}
        <h2>Shoutouts you sent</h2>
        <ul aria-label="Shoutouts you sent">
          {#each got.sent as s (s.id)}
            <li class="panel" tabindex="-1" data-sent={s.id}>
              <p class="who">To {s.to} · <time datetime={s.at}>{ago(s.at)}</time></p>
              <p class="body">“{s.line}”</p>
              <button type="button" class="quiet" onclick={() => { about = { id: s.id, handle: s.to }; removing = true; }}>Take it back</button>
            </li>
          {/each}
        </ul>
        {#if got.older.sent}<button type="button" class="lk-btn ghost wide" aria-disabled={busy === 'sent'} onclick={() => older('sent')}>{busy === 'sent' ? 'Getting more…' : 'Show older ones you sent'}</button>{/if}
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
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; color: var(--t-text); overflow-wrap: anywhere; }
  .got { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); border-top: 0; }
  .got .body { font: 500 calc(28px * var(--lk-a)) / 1.2 var(--lk-display); }
  .chips, .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row { justify-content: space-between; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .quiet { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; cursor: pointer; }
</style>
