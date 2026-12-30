<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- One challenge, from invite to result: MJ-26 (invite), MJ-27 (play or cheer), MJ-28 (in progress), MJ-30 (result). F9 (22 Dec
     2026): real, /api/challenges/[id]. Never a score. Stand-in: every man in the rival Fireside may say yes (not decided). -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ScoringSheet from '$lib/components/ScoringSheet.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { answerInvite, challengeWhyNot, loadChallenge, takePart, timeLeft, type Side } from '$lib/challenges-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadChallenge>> | null>(null);
  const c = $derived(got?.state === 'ok' ? got.challenge : null);
  let head = $state<HTMLElement>(); // the button he pressed goes away, so the focus moves to the heading
  let busy = $state(false), changing = $state(false), hidden = $state(false), scoring = $state(false), error = $state('');
  async function load() { got = null; got = await loadChallenge(fetch, id); }
  onMount(() => { void load(); });
  async function fresh() { const r = await loadChallenge(fetch, id); if (r.state === 'ok') got = r; else await load(); }

  const SIDES: Side[] = ['from', 'to'];
  const member = $derived(!!c && (c.sides.from.mine || c.sides.to.mine)), both = $derived(!!c && c.sides.from.mine && c.sides.to.mine);
  const inIt = $derived(!!c && (c.me.play !== null || c.me.cheer !== null));
  const code = $derived(!c ? undefined : c.phase === 'done' ? 'MJ-30' : c.phase === 'running' ? (inIt && !changing ? 'MJ-28' : 'MJ-27') : 'MJ-26');
  /** one tap each: play for his own, cheer for his own, cheer for either from outside; in both, play one and cheer the other */
  const choices = $derived.by(() => {
    if (!c) return [];
    const o: { label: string; play: Side | null; cheer: Side | null }[] = [], n = (s: Side) => c.sides[s].name;
    for (const s of SIDES) if (c.sides[s].mine) o.push({ label: `Play for ${n(s)}`, play: s, cheer: null });
    if (both) for (const s of SIDES) { const x = s === 'from' ? 'to' : 'from'; o.push({ label: `Play for ${n(s)}, cheer for ${n(x)}`, play: s, cheer: x }); }
    for (const s of SIDES) if (c.sides[s].mine || !member) o.push({ label: `Cheer for ${n(s)}`, play: null, cheer: s });
    return o;
  });
  const part = $derived(!c ? '' : [c.me.play && `You're playing for ${c.sides[c.me.play].name}.`, c.me.cheer && `You're cheering for ${c.sides[c.me.cheer].name}.`].filter(Boolean).join(' '));
  async function run(work: () => ReturnType<typeof takePart>, what: string, done: string, undo?: () => void) {
    if (busy) return;
    busy = true; error = '';
    const r = await work();
    if (r.ok) { changing = false; await fresh(); await tick(); head?.focus(); if (done) toast(done, { kind: 'done', action: undo ? { label: 'Undo', run: undo } : undefined }); } else { error = challengeWhyNot(what, r.reason); if (r.reason === 'too_late') await fresh(); }
    busy = false;
  }
  /** F221: Undo puts back exactly what the server held before, also "not in it" */
  const choose = (o: { play: Side | null; cheer: Side | null }, undoing = false) => {
    const was = { play: c?.me.play ?? null, cheer: c?.me.cheer ?? null };
    return run(() => takePart(fetch, id, o.play, o.cheer), undoing ? 'Nothing changed.' : 'That was not saved.', undoing ? 'Undone.' : o.play || o.cheer ? "You're in." : 'You are out of this one.', undoing ? undefined : () => void choose(was, true));
  };
  async function noThanks() {
    if (busy) return;
    busy = true; error = '';
    const r = await answerInvite(fetch, id, 'hide');
    if (r.ok) { hidden = true; await tick(); head?.focus(); } else error = challengeWhyNot('That was not saved.', r.reason);
    busy = false;
  }
  /** the end, as he should read it: his play first, then his cheer */
  const end = $derived.by(() => {
    if (!c?.won) return null;
    if (c.won === 'nobody') return { head: 'No result this time', body: 'It needs three men with Man Power on for each side. It is not on the board.' };
    if (c.won === 'draw') return { head: "It's a draw", body: `${c.sides.from.name} and ${c.sides.to.name} finished level. Well played, all of you.` };
    const win = c.sides[c.won].name, his = c.me.play ?? c.me.cheer;
    if (!his) return { head: `${win} won`, body: 'Seven days of brothers showing up for each other.' };
    if (c.me.play) return c.me.play === c.won ? { head: 'You won, brothers', body: `${win} took this one. Well played.` } : { head: `${win} won this one`, body: `${c.sides[c.me.play].name} stood together all week. Nobody lost any Man Power.` };
    return his === c.won ? { head: `${win} won`, body: 'The Fireside you cheered for took it.' } : { head: `${win} won this one`, body: 'The Fireside you cheered for came up short. Your voice still counted.' };
  });
  const lost = $derived(!!c && !!c.won && (c.won === 'from' || c.won === 'to') && c.me.play !== null && c.me.play !== c.won);
</script>

<svelte:head><title>Fireside challenge · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code={code} data-state={got?.state ?? 'loading'} data-phase={c?.phase}>
    {#if c && end}
      <span class="badge" aria-hidden="true"><Icon name={c.won === 'draw' ? 'handshake' : lost ? 'heart-handshake' : 'star'} size={28}/></span>
      <h1>{end.head}</h1>
      <p class="lede">{end.body}</p>
      {#if c.me.play && c.me.cheer && (c.won === 'from' || c.won === 'to')}<p>You cheered for {c.sides[c.me.cheer].name}{c.me.cheer === c.won ? ', and they won.' : '.'}</p>{/if}
      {#if lost}<p class="panel">Every step you took this week still counts for you.</p>{/if}
      <a class="lk-btn wide" href="/challenges/leaderboard">See the board</a>
    {:else if c}
      <h1 tabindex="-1" bind:this={head}>{c.sides.from.name} and {c.sides.to.name}</h1>
      <p class="lede">{c.theme}. {c.blurb}</p>
      {#if hidden}<section class="panel" role="status"><h2>Fine</h2><p>You won't see this invite in your list. Nobody is told. Another man in your Fireside may still say yes.</p><a class="lk-btn wide" href="/challenges">All challenges</a></section>
      {:else if c.phase === 'lapsed'}<p class="panel" role="status">Nobody said yes in time, so this one did not start. It is not on the board.</p>
      {:else if c.phase === 'invited' && c.me.mayAccept}
        <section class="panel" aria-labelledby="mj26-h"><h2 id="mj26-h">{c.sides.from.name} challenges you</h2>
          <p>It runs for 7 days from the moment one of you says yes. After that, every man chooses for himself. {timeLeft(c.answerBy)} to answer.</p>
          <button type="button" class="lk-btn wide" data-action="mj26.accept" disabled={busy} onclick={() => run(() => answerInvite(fetch, id, 'accept'), 'Your answer was not sent.', 'It has started.')}>Accept</button>
          <button type="button" class="lk-btn ghost wide" data-action="mj26.hide" disabled={busy} onclick={noThanks}>No thanks</button>
        </section>
      {:else if c.phase === 'invited'}<section class="panel" role="status"><h2>Sent</h2><p>Waiting for a man in {c.sides.to.name} to say yes. {timeLeft(c.answerBy)}. If nobody does, it ends quietly.</p></section>
      {:else}
        <p class="panel days"><strong>{timeLeft(c.endsAt ?? '')}</strong></p>
        {#if inIt && !changing}<section class="panel" role="status" data-part><h2>Your part</h2><p>{part}</p>
            {#if !c.me.manPowerOn}<p>Your Man Power is off, so you add nothing to the score. <a href="/profile/man-power">Switch it on</a></p>{/if}
            <button type="button" class="lk-btn ghost wide" data-action="mj28.change" onclick={() => (changing = true)}>Change it</button></section>
        {:else}<section class="panel" aria-labelledby="mj27-h"><h2 id="mj27-h">Play or cheer</h2>
            <p>Men in MCSA will see your name here for the 7 days, unless you hide that Fireside on your profile.</p>
            {#each choices as o (o.label)}<button type="button" class="lk-btn wide" class:ghost={!o.play} disabled={busy} onclick={() => choose(o)}>{o.label}</button>{/each}
            {#if inIt}<button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => choose({ play: null, cheer: null })}>Step out</button><button type="button" class="lk-btn ghost wide" onclick={() => (changing = false)}>Leave it as it is</button>{/if}
          </section>{/if}
        {#each SIDES as s (s)}{@const x = c.sides[s]}
          <section class="panel" aria-label={x.name} data-side={s}><h2>{x.name}</h2>
            <p><strong>Playing:</strong> {x.playing.join(', ') || 'no other names yet'}</p><p><strong>Cheering:</strong> {x.cheering.join(', ') || 'no other names yet'}</p></section>
        {/each}
        {#if c.sides.from.more || c.sides.to.more}<p class="small">There are more men than the names shown.</p>{/if}
      {/if}
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      {#if c.phase !== 'lapsed'}<button type="button" class="lk-btn ghost wide" data-action="scoring" onclick={() => (scoring = true)}>How scoring works</button>{/if}
    {:else}<h1>Fireside challenge</h1>{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="this challenge" retry={load} gone="This challenge is not here, or it is not for one of your Firesides."/>{/if}{/if}
    <p class="small"><a href="/challenges">All challenges</a></p>
  </main>
</LookPage>
<ScoringSheet bind:open={scoring}/>
<Toaster/>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .panel.days strong { font: 500 calc(40px * var(--lk-a)) / 1.05 var(--lk-display); }
  .badge { display: inline-flex; margin-top: 16px; color: var(--t-accent); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a, .panel p a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; text-decoration: underline; }
</style>
