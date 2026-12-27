<!-- N96 Wins wall. F2 (22 Dec 2026): real, from GET /api/wins. Newest first, never ranked; counts are the author's alone
     (Δ133). "Try this too" is there only when the author ticked it (Δ163) and starts a Plan on this phone. The shoutouts
     shown here are the ones the man who got them chose to show (N103).
     G105 (docs/design/fire-2026-12-25): the newest win is large, the rest are open rows. Only the look; words, order and buttons are as they were. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import walls from '../../../config/walls.v0.json';
  import { react, whyNot, ago } from '$lib/post-client';
  import { loadWins, tryWin, type Page, type Win } from '$lib/walls-client';

  const copy = POSTS_RALLY_WINS.n96;
  let theme = $state('');
  let got = $state<Page<Win> | null>(null);
  let busy = $state('');
  let open = $state(false);
  let about = $state<{ kind: 'post' | 'shoutout'; id: string; handle: string } | null>(null);
  let turn = 0;

  async function load() {
    const mine = ++turn;
    got = null;
    const r = await loadWins(fetch, { theme });
    if (mine === turn) got = r; // an older answer never replaces a newer choice
  }
  onMount(() => { void load(); });
  function pick(t: string) { if (t !== theme) { theme = t; void load(); } }

  async function loadMore() {
    if (got?.state !== 'ok' || !got.more || busy) return;
    const mine = turn;
    busy = 'more';
    const r = await loadWins(fetch, { theme, after: got.more });
    busy = '';
    if (mine !== turn) return;
    if (r.state === 'ok') got = { ...got, items: [...got.items, ...r.items], more: r.more };
    else toast("Couldn't get more wins. Try again.", { kind: 'error' });
  }

  async function toggle(w: Win, kind: 'respect' | 'solidarity') {
    if (busy) return;
    const key = kind === 'respect' ? 'myRespect' : 'mySolidarity', on = !w[key];
    busy = w.id + kind;
    const r = await react(fetch, w.id, kind, on);
    busy = '';
    if (r.ok) {
      w[key] = on;
      if (w.counts) w.counts[kind === 'respect' ? 'respectN' : 'solidarityN'] += on ? 1 : -1;
    } else toast(whyNot("That didn't save.", r.reason), { kind: 'error' });
  }

  async function tryToo(w: Win) {
    if (busy) return;
    busy = w.id + 'try';
    const r = await tryWin(fetch, w.id);
    busy = '';
    if (!r.ok) { toast(whyNot("Couldn't start that.", r.reason), { kind: 'error' }); return; }
    w.tried = true;
    await goto('/better-man/plans/new', { state: { planTitle: String(r.body.body) } }); // kept out of the address
  }
  const report = (kind: 'post' | 'shoutout', id: string, handle: string) => { about = { kind, id, handle }; open = true; };
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

{#snippet heavyCard()}
  <aside class="heavy-offer" data-plain="" aria-label="Help is available">
    <p>Those words sound heavy. Help is always one tap away.</p>
    <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
  </aside>
{/snippet}

<HelpLink/>
<LookPage>
  <main class="wins lk-open" data-screen-code="N96" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <HeavyOffer/>
    <p class="lede">{copy.lead}</p>
    <a class="lk-btn wide" data-action="n96.shareWin" href="/wins/new">{copy.shareWinCta}</a>

    <div class="chips" role="group" aria-label="Show wins about">
      <button type="button" class="chip" aria-pressed={theme === ''} onclick={() => pick('')}>All</button>
      {#each walls.wins.themes as t (t)}<button type="button" class="chip" aria-pressed={theme === t} onclick={() => pick(t)}>{t}</button>{/each}
    </div>

    {#if got?.state === 'ok'}
      {#if got.shoutouts.length}
        <section aria-labelledby="n96-sh">
          <h2 id="n96-sh">Shoutouts</h2>
          <ul class="list">
            {#each got.shoutouts as s (s.id)}
              <li class="item" data-shoutout={s.id}>
                <p class="who">{s.from} to {s.mine ? 'you' : s.to}{#if s.reason}{' · ' + s.reason}{/if}</p>
                <p class="body">“{s.line}”</p>
                {#if s.mine}<a class="quiet" href="/shoutouts">Change where it shows</a>
                {:else}<button type="button" class="quiet" onclick={() => report('shoutout', s.id, s.from)}>Report</button>{/if}
              </li>
            {/each}
          </ul>
        </section>
      {/if}
      {#if got.items.length}
        <ul class="list" aria-label="Wins">
          {#each got.items as w, i (w.id)}
            <li class="item" class:first={i === 0 && w.body.length <= 140} data-win={w.id}>
              <p class="who">{w.mine ? 'You' : w.handle} · {w.theme} · <time datetime={w.at}>{ago(w.at)}</time>{#if w.edited}{' · Edited'}{/if}</p>
              <p class="body">{w.body}</p>
              <div class="acts">
                <button type="button" class="lk-act" data-action="n96.respect" aria-pressed={w.myRespect} onclick={() => toggle(w, 'respect')}><Icon name="flame" size={18}/> {copy.respectLabel}</button>
                <button type="button" class="lk-act" data-action="n96.solidarity" aria-pressed={w.mySolidarity} onclick={() => toggle(w, 'solidarity')}><Icon name="heart-handshake" size={18}/> Solidarity</button>
                {#if w.othersCanTry && !w.mine}<button type="button" class="lk-act" data-action="n96.try" disabled={busy === w.id + 'try'} onclick={() => tryToo(w)}><Icon name={w.tried ? 'check' : 'arrow-right'} size={16}/> {w.tried ? 'Try it again' : 'Try this too'}</button>{/if}
              </div>
              {#if w.counts}<p class="who" data-counts={w.own ? 'own' : 'shown'}>{w.counts.respectN} Respect · {w.counts.solidarityN} Solidarity{#if w.own}{w.own.showCounts ? '. You show these to everyone.' : '. Only you see this.'}{/if}</p>{/if}
              {#if w.own && w.othersCanTry}<p class="who" data-tried>{w.own.triedN === 1 ? '1 man is' : `${w.own.triedN} men are`} trying it. Only you see this.</p>{/if}
              <div class="row">
                <a class="quiet" href="/posts/{w.id}">{w.mine ? 'Replies, edit or delete' : 'Replies'}</a>
                {#if !w.mine}<button type="button" class="quiet" onclick={() => report('post', w.id, w.handle)}>Report</button>{/if}
              </div>
            </li>
          {/each}
        </ul>
        {#if got.more}<button type="button" class="lk-btn ghost wide" data-action="n96.more" disabled={busy === 'more'} onclick={loadMore}>{busy === 'more' ? 'Getting more…' : 'Show older wins'}</button>{/if}
      {:else}
        <EmptyState icon="star" text={theme ? copy.emptyText : 'No wins yet. Yours can be the first.'} cta={theme ? copy.clearFiltersLabel : undefined} action="n96.clear" onclick={() => pick('')}/>
      {/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="the Wins wall" retry={load}/>
    {/if}
    <a class="quiet" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>
{#if about}{#key about.id}<ReportSheet bind:open kind={about.kind} ref={about.id} targetHandle={about.handle}/>{/key}{/if}
<Toaster/>

<style>
  .wins, .wins section { display: flex; flex-direction: column; gap: var(--rel-md); }
  [data-shoutout] .body { font: 500 min(calc(24px * var(--lk-a)), 11vw) / 1.18 var(--lk-display); font-synthesis: none; }
  .wins h2 { margin: 0; font: 500 min(calc(26px * var(--lk-a)), 12vw) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  /* L1511: the themes are words, as in the sticker picker, so the wins are the only things with weight */
  .chips { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .chip { min-height: 48px; min-width: 48px; padding: 0; border: 0; background: none; color: var(--t-muted); font: 600 calc(15px * var(--lk-a)) / 1.2 "DM Sans", system-ui, sans-serif; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
  .chip[aria-pressed='true'] { color: var(--t-text); font-weight: 700; text-decoration: underline; text-decoration-color: var(--w-ember-text); text-decoration-thickness: 2px; text-underline-offset: 7px; }
  .row { justify-content: space-between; }
  .list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--lk-hair); }
  .item { padding: 20px 0 8px; border-bottom: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 8px; }
  section .item:last-child { border-bottom: 0; }
  .first { padding-top: 28px; }
  .first .body { font: 500 min(calc(40px * var(--lk-a)), 13vw) / 1.06 var(--lk-display); text-wrap: balance; }
  .acts { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(17.5px * var(--lk-a)); line-height: 1.45; color: var(--t-text); white-space: pre-wrap; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; min-width: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; cursor: pointer; }
</style>
