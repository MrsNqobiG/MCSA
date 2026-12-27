<!-- N98 What are you working towards? (L1108). Up to three picks from the operator's two lists, side by side and never ranked.
     Most are saved with his account; the ones about health or faith, and his own words, stay encrypted on this phone.
     Nobody sees anything until he says who. Opened from joining and from Edit profile. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { SubmitButton } from '$lib/look/kit/index.js';
  import { read, send } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import { onPhone, keepOnPhone } from '$lib/striving-store.js';
  import cfg from '../../../../config/striving.v0.json';

  type Pick = { id: string; label: string; theme: string; start: string; phoneOnly?: boolean };
  const ALL = cfg.groups.flatMap((g) => g.picks as Pick[]);
  const mineOnly = (id: string) => ALL.some((p) => p.id === id && p.phoneOnly);
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let picks = $state<string[]>([]), own = $state(''), seen = $state('nobody');
  let busy = $state(false), said = $state(''), failed = $state(''), was = $state('');
  const joining = $derived(page.url.searchParams.get('from') === 'joining');
  const on = $derived(joining ? '/welcome/privacy' : '/profile/edit');
  const now = $derived(JSON.stringify([[...picks].sort(), own.trim(), seen]));
  const count = $derived(picks.length + (own.trim() ? 1 : 0));
  const chosen = $derived(ALL.filter((p) => picks.includes(p.id)));
  const shows = $derived(chosen.some((p) => !p.phoneOnly));
  const secret = $derived(chosen.filter((p) => p.phoneOnly).map((p) => p.label));

  async function load() {
    view = 'loading';
    const r = await read(fetch, '/api/profile/striving');
    if (r.state !== 'ok') { view = r.state === 'signed_out' ? 'signed_out' : 'error'; return; }
    try {
      const kept = await onPhone();
      picks = [...(r.body.picks as string[]), ...kept.picks]; own = kept.own; seen = String(r.body.seen); was = now; view = 'ok';
    } catch { view = 'error'; }
  }
  onMount(() => { void load(); });

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true; said = failed = '';
    const sent = now;
    try {
      await keepOnPhone({ picks: picks.filter(mineOnly), own: own.trim() });
      const r = await send(fetch, 'POST', '/api/profile/striving', { picks: picks.filter((p) => !mineOnly(p)), seen });
      if (r.ok) { was = sent; said = 'Saved.'; } else failed = whyNot('Not saved. Your picks are still here.', r.reason);
    } catch { failed = "Not saved. This phone's private storage didn't take it. Your picks are still here."; }
    busy = false;
  }
</script>

<svelte:head><title>What are you working towards? · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="strive lk-open" data-screen-code="N98" data-state={view}>
    <h1>What are you working towards?</h1>
    {#if view === 'ok'}
      <p class="lede">Pick up to three. Change them any time.</p>
      <form onsubmit={save}>
        <div class="two">
          {#each cfg.groups as g (g.id)}
            <fieldset>
              <legend>{g.name}</legend>
              {#each g.picks as Pick[] as p (p.id)}
                <label class="tick" class:on={picks.includes(p.id)} class:off={count >= cfg.most && !picks.includes(p.id)}>
                  <input type="checkbox" value={p.id} bind:group={picks} disabled={count >= cfg.most && !picks.includes(p.id)} /><span>{p.label}</span>
                </label>
              {/each}
            </fieldset>
          {/each}
        </div>
        <label class="own" for="n98-own">Something else, in your own words</label>
        <input id="n98-own" maxlength="80" autocomplete="off" bind:value={own} disabled={picks.length >= cfg.most} aria-describedby="n98-left" />
        <p class="small" id="n98-left" role="status">{count === cfg.most ? "That's three. Take one off to pick another." : `${count} of ${cfg.most} picked.`}</p>
        {#if secret.length || own.trim()}
          <p class="note">{[...secret, ...(own.trim() ? ['your own words'] : [])].join(', ')}: kept encrypted on this phone. Never sent to us, never shown to anyone.</p>
        {/if}
        {#if shows}
          <fieldset class="seen">
            <legend>Who can see {secret.length || own.trim() ? 'the others' : 'them'} on your profile and your welcome card?</legend>
            {#each cfg.seen as s (s.id)}<label class="tick"><input type="radio" name="seen" value={s.id} bind:group={seen} /><span>{s.label}</span></label>{/each}
          </fieldset>
        {/if}
        <SubmitButton label="Save" waiting="Saving…" state={busy ? 'waiting' : 'idle'} />
        <p class="small" role="status">{failed || (now === was ? said : '')}</p>
      </form>
      {#if now === was && chosen.length}
        <section aria-labelledby="n98-next">
          <h2 id="n98-next">A first step, if you want one</h2>
          {#each chosen as p (p.id)}
            <div class="next">
              <p><b>{p.label}</b><br />{p.start}</p>
              <button type="button" class="lk-btn ghost wide" onclick={() => goto('/better-man/plans/new', { state: { planTitle: p.start } })}>Make it a plan<span class="sr"> for {p.label}</span></button>
            </div>
          {/each}
          <p class="small">Crews on the same road: {[...new Set(chosen.map((p) => p.theme))].join(', ')}. <a href="/crews">See the crews</a></p>
        </section>
      {/if}
      <p><a class="back" href={on}>{joining ? (now === was && count ? 'Next' : 'Skip') : 'Back'}</a></p>
    {:else if view === 'loading'}<p role="status">Loading…</p>
    {:else if view === 'signed_out'}
      <p class="lede" role="status">Sign in to pick what you're working towards.</p>
      <a class="lk-btn wide" href="/signin">Sign in</a>
      <p><a class="back" href={joining ? on : '/'}>{joining ? 'Skip' : 'Back'}</a></p>
    {:else}
      <p class="lede" role="status">Your picks didn't load.</p>
      <button type="button" class="lk-btn wide" onclick={load}>Try again</button>
      <p><a class="back" href={on}>{joining ? 'Skip' : 'Back'}</a></p>
    {/if}
  </main>
</LookPage>

<style>
  form { display: flex; flex-direction: column; gap: 14px; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; align-items: start; }
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  legend { padding: 0 0 8px; font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); }
  .tick { min-height: 52px; padding: 8px 0; display: flex; align-items: center; gap: 10px; border-top: 1px solid var(--lk-hair); font-size: calc(15px * var(--lk-a)); line-height: 1.3; cursor: pointer; }
  .tick span { min-width: 0; overflow-wrap: break-word; }
  .tick.on { font-weight: 700; }
  .tick.off { color: var(--t-muted); cursor: default; }
  .tick input { width: 24px; height: 24px; margin: 0; flex: none; accent-color: var(--t-accent); }
  .own { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  #n98-own { min-height: 52px; padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--t-muted); color: var(--t-text); font: inherit; font-size: calc(16px * var(--lk-a)); }
  .small, .note { margin: 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .note { color: var(--t-text); }
  .next { padding: 14px 0; display: flex; flex-direction: column; gap: 10px; border-top: 1px solid var(--lk-hair); }
  .next p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.45; }
  .strive section h2 { margin: 0 0 10px; font: 500 calc(27px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
