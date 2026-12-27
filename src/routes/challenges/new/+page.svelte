<!-- MJ-25 Pick a rival. F9 (22 Dec 2026): real, POST /api/challenges. Private and sensitive Firesides are never listed; a record is
     shown, never Man Power. Stand-in: every man in a Fireside may send one (the operator has not decided who may).
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import ScoringSheet from '$lib/components/ScoringSheet.svelte';
  import { challengeWhyNot, loadHome, MAN_POWER, recordWords, sendTo } from '$lib/challenges-client';

  const themes = MAN_POWER.challenge.themes;
  let got = $state<Awaited<ReturnType<typeof loadHome>> | null>(null);
  const home = $derived(got?.state === 'ok' ? got.home : null);
  const mine = $derived(home?.firesides.filter((f) => f.mine) ?? []);
  let from = $state(''), to = $state(''), theme = $state(themes[0]), scoring = $state(false), busy = $state(false), error = $state('');
  const me = $derived(mine.find((f) => f.id === from));
  const rivals = $derived(home?.firesides.filter((f) => f.id !== from) ?? []);
  async function load() {
    got = null; got = await loadHome(fetch);
    if (got.state === 'ok') { const free = got.home.firesides.filter((f) => f.mine); from = (free.find((f) => !f.busy && !f.waiting) ?? free[0])?.id ?? ''; }
  }
  onMount(() => { theme = themes[Math.floor(Math.random() * themes.length)]; void load(); });
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!to || to === from) { error = 'Pick a rival first.'; return; }
    busy = true; error = '';
    const r = await sendTo(fetch, from, to, theme.id);
    if (r.ok) { await goto('/challenges/' + String(r.body.id)); return; }
    error = challengeWhyNot('The challenge was not sent.', r.reason); busy = false;
  }
</script>

<svelte:head><title>Pick a rival · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code="MJ-25" data-state={got?.state ?? 'loading'}>
    <h1>Pick a rival</h1>
    <p class="lede">Seven days, no stakes. They can let it go, and it costs nobody anything.</p>
    {#if home && !mine.length}<p class="panel" role="status">Join an open Fireside first. Private and sensitive ones never take part.</p><a class="lk-btn wide" href="/?screen=rooms">See the Firesides</a>
    {:else if home}
      <form class="f9" onsubmit={submit} novalidate>
        <fieldset class="panel"><legend>Your Fireside</legend>
          {#each mine as f (f.id)}<label class="pick"><input type="radio" name="from" value={f.id} bind:group={from} /><span>{f.name}{#if f.busy}<small>In a challenge now</small>{:else if f.waiting}<small>An invite is waiting for an answer</small>{/if}</span></label>{/each}
        </fieldset>
        {#if me?.busy || me?.waiting}<p class="panel" role="status">This one already has a challenge or an invite waiting. One at a time.</p><a class="lk-btn wide" href="/challenges">See what is on</a>
        {:else}
          <fieldset class="panel"><legend>Your rival</legend>
            {#each rivals as f (f.id)}<label class="pick"><input type="radio" name="to" value={f.id} disabled={f.busy} bind:group={to} /><span>{f.name}<small>{f.busy ? 'Busy with another challenge' : recordWords(f.record)}</small></span></label>
            {:else}<p>There is no other Fireside to challenge yet.</p>{/each}
          </fieldset>
          <section class="panel" aria-labelledby="mj25-t"><h2 id="mj25-t">The story: {theme.name}</h2><p>{theme.blurb} Drawn for you. It is only a story.</p></section>
          {#if error}<p class="err" role="alert">{error}</p>{/if}
          <button type="submit" class="lk-btn wide" data-action="mj25.send" disabled={busy || !rivals.length}>{busy ? 'Sending…' : 'Send the challenge'}</button>
        {/if}
      </form>
      <button type="button" class="go" data-action="mj25.scoring" onclick={() => (scoring = true)}>How scoring works</button>
    {:else}{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="the Firesides" retry={load}/>{/if}{/if}
    <p class="small"><a href="/challenges">All challenges</a></p>
  </main>
</LookPage>
<ScoringSheet bind:open={scoring}/>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  fieldset { border-width: 1px 0 0; min-width: 0; }
  legend { float: left; width: 100%; padding: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); }
  .pick { clear: both; display: flex; align-items: center; gap: 14px; min-height: 48px; padding: 6px 0; font-size: calc(17px * var(--lk-a)); line-height: 1.3; }
  .pick + .pick { border-top: 1px solid var(--lk-hair); padding-top: 14px; }
  .pick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
  .pick small { display: block; font-size: calc(13.5px * var(--lk-a)); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
</style>
