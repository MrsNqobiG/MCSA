<!-- MJ-35 Suggest an award. F8 (22 Dec 2026): real, POST /api/crews/[id]/awards. Private; he sees only his own. Grootman awards
     (GM-28) will use the same method once grootman rules are approved.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import { crewWhyNot, loadAwards, suggest } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadAwards>> | null>(null);
  const a = $derived(got?.state === 'ok' ? got.awards : null);
  let picks = $state<Record<string, string>>({});
  let error = $state(''), busy = $state(false), sent = $state(false), skipped = $state(false);
  async function load() {
    got = null; got = await loadAwards(fetch, id);
    if (got.state === 'ok') picks = Object.fromEntries(got.awards.suggest.men.flatMap((m) => (m.pick && a?.suggest.names.includes(m.pick) ? [[m.handle, m.pick]] : [])));
  }
  onMount(() => { void load(); });
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    const list = Object.entries(picks).filter(([, name]) => name).map(([handle, name]) => ({ handle, name }));
    busy = true; error = '';
    const r = await suggest(fetch, id, list);
    if (r.ok) { skipped = Number(r.body.skipped) > 0; sent = true; } else error = crewWhyNot('Your suggestions were not sent. They are still here.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Suggest awards · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="suggest lk-open" data-screen-code="MJ-35" data-state={sent ? 'sent' : got?.state ?? 'loading'}>
    <h1>Suggest awards</h1>
    <p class="lede">Pick one that fits each brother, or leave him open. Nobody ever sees who suggested what.</p>
    {#if sent}<section class="panel" role="status"><h2>Saved</h2>{#if skipped}<p>Some were left out: that man or that name is no longer in the awards.</p>{/if}<p>You can change them until the month ends.</p><a class="lk-btn wide" href="/crews/{id}/awards">Back to awards</a></section>
    {:else if a && a.state !== 'on'}<p class="panel" role="status">Awards are not on for you in this crew yet.</p><a class="lk-btn wide" href="/crews/{id}/awards">Back to awards</a>
    {:else if a && !a.suggest.men.length}<p class="panel" role="status">No other man in your crew has switched awards on yet.</p><a class="lk-btn wide" href="/crews/{id}/awards">Back to awards</a>
    {:else if a}
      <form class="lk-form" onsubmit={submit} novalidate>
        {#each a.suggest.men as m (m.handle)}
          <fieldset class="panel"><legend>{m.handle}</legend><div class="chips">
            {#each a.suggest.names as n (n)}<button type="button" class="chip" aria-pressed={picks[m.handle] === n} onclick={() => (picks[m.handle] = picks[m.handle] === n ? '' : n)}>{n}</button>{/each}
          </div></fieldset>
        {/each}
        {#if error}<p class="err" role="alert">{error}</p>{/if}
        <button type="submit" class="lk-btn wide" data-action="mj35.send" disabled={busy}>{busy ? 'Sending…' : 'Send my suggestions'}</button>
        <a class="go" href="/crews/{id}/awards">Skip</a>
      </form>
    {:else}<PageState state={got?.state ?? 'loading'} what="the awards" retry={load} gone="You are not in this crew."/>{/if}
    <p class="small"><a href="/crews/{id}">Back to the crew</a></p>
  </main>
</LookPage>

<style>
  .suggest { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  form { display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; min-width: 0; }
  legend { float: left; max-width: 100%; padding: 0; overflow-wrap: anywhere; font: 500 min(calc(28px * var(--lk-a)), 11vw) / 1.1 var(--lk-display); }
  .chips { clear: both; display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 8px 12px; text-align: left; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-weight: 600; }
  .chip[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--w-ember); }
  .chip[aria-pressed='true']::before { content: '✓ '; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
