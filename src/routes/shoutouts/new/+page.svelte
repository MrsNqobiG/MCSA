<!-- N102 Send a shoutout. F2 (22 Dec 2026): real, POST /api/shoutouts. He picks from the men he may thank; a grootman can also
     type a handle. No reason is picked for him (Δ083). A "no" never says why, so nothing about the other man leaks. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import KeptWords from '$lib/look/KeptWords.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import walls from '../../../../config/walls.v0.json';
  import { refForContent } from '$lib/client-ref.js';
  import { whyNot } from '$lib/post-client';
  import { loadShoutouts, sendShoutout, type Shoutouts } from '$lib/walls-client';

  const copy = CREWS_COMMUNITY.n102;
  let got = $state<Shoutouts | null>(null);
  let to = $state('');
  let value = $state('');
  let keeper = $state<ReturnType<typeof KeptWords>>(); // F124: his unfinished line stays on his phone
  let reason = $state('');
  let toError = $state('');
  let error = $state('');
  let sending = $state(false);
  const refFor = refForContent();

  async function load() {
    got = null;
    got = await loadShoutouts(fetch);
    if (got.state !== 'ok' || to) return;
    const asked = page.url.searchParams.get('to') ?? '';
    to = got.anyone || got.people.includes(asked) ? asked : got.people.length === 1 ? got.people[0] : '';
  }
  onMount(() => { void load(); });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    const line = value.trim();
    toError = to.trim() ? '' : 'Say who it is for.';
    error = line ? '' : 'Write one line first.';
    if (toError || error) return;
    sending = true;
    const what = { to: to.trim(), line, reason: reason || null };
    const r = await sendShoutout(fetch, { ...what, clientRef: refFor(what) }); // sent again after a lost answer, it lands once
    if (r.ok) { await keeper?.sent(); carryHelp(line); await goto('/shoutouts'); toast('Sent. Only he can see it, unless he shows it.', { kind: 'done' }); return; }
    if (r.reason === 'not_allowed' || r.reason === 'bad_request') toError = `You can't send a shoutout to ${to.trim()}. Check the handle.`;
    else error = r.reason === 'daily_cap' ? copy.capReachedNotice : whyNot('Your shoutout was not sent. It is still here.', r.reason);
    sending = false;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

{#snippet heavyCard()}
  <aside class="heavy-offer" data-plain="" aria-label="Help is available">
    <p>Those words sound heavy. Real human help is one tap away right now.</p>
    <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
  </aside>
{/snippet}

<HelpLink/>
<LookPage>
  <main class="shout-new" data-screen-code="N102" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state !== 'ok'}
      <PageState state={got?.state ?? 'loading'} what="who you can thank" retry={load}/>
    {:else if !got.people.length && !got.anyone}
      <p class="panel" role="status" data-nobody>You can send a shoutout once you have a grootman or a crew.</p>
    {:else}
      <form class="lk-form panel" onsubmit={submit} novalidate>
        {#if got.people.length}
          <fieldset>
            <legend>Who is it for?</legend>
            <div class="chips">{#each got.people as p (p)}<button type="button" class="chip" aria-pressed={to === p} onclick={() => { to = p; toError = ''; }}>{p}</button>{/each}</div>
          </fieldset>
        {/if}
        {#if got.anyone}<Field bind:value={to} name="to" label={got.people.length ? 'Or any man, by handle' : 'His handle'} maxlength={24} error={toError || undefined}/>
        {:else if toError}<p class="err" role="alert">{toError}</p>{/if}
        <Field bind:value name="shoutoutLine" label={copy.lineLabel} hint={copy.lineHint} multiline maxlength={walls.shoutouts.maxLength} error={error || undefined}/>
        <KeptWords bind:this={keeper} bind:value box="shoutout" max={walls.shoutouts.maxLength}/>
        <HeavyOffer text={value}/>
        <fieldset>
          <legend>Reason (optional)</legend>
          <div class="chips">{#each walls.shoutouts.reasons as r (r)}<button type="button" class="chip" data-reason={r} aria-pressed={reason === r} onclick={() => { reason = reason === r ? '' : r; }}>{r}</button>{/each}</div>
        </fieldset>
        <button type="submit" class="lk-btn wide" disabled={sending}>{sending ? 'Sending…' : copy.submitLabel}</button>
      </form>
    {/if}
    <a class="quiet" href="/shoutouts">Your shoutouts</a>
  </main>
</LookPage>
<Toaster/>

<style>
  .shout-new { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; overflow-wrap: anywhere; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .err { margin: 0; font-size: calc(13.5px * var(--lk-a)); font-weight: 600; color: var(--t-text); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font-weight: 700; }
</style>
