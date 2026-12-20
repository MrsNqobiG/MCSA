<!-- Batch 06 · N11 Weekly Fireside ritual [P].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast, Icon).
     Never starts without a moderator present [P]; three opening questions, text thread, optional C24 on close.
     Reviewed 19 Dec: demo only — answers are shown on this page and sent nowhere, and the words say so (no fake "sent"). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { MAJITA_P2, resolveRitualState } from '$lib/majita-part2.js';

  type RitualEntry = { id: string; handle: string; body: string; queued: boolean };

  const copy = MAJITA_P2.n11;
  const roomName = $derived((page.url.searchParams.get('room') ?? 'Fatherhood').trim().slice(0, 48) || 'Fatherhood');
  const modPresent = $derived(page.url.searchParams.get('mod') !== '0');
  const rawState = $derived(page.url.searchParams.get('state') ?? 'live');

  let joined = $state(false);
  let closedLocal = $state(false);
  let value = $state('');
  let helpedAnswer = $state('');
  let entries: RitualEntry[] = $state([
    { id: 'r1', handle: 'Mod_demo', body: 'Welcome brothers. Take a breath and answer whichever question fits tonight.', queued: false }
  ]);

  const ritualState = $derived(
    closedLocal ? 'ended' : resolveRitualState({ requestedState: rawState, moderatorPresent: modPresent })
  );
  const modIconProps = $derived({ name: modPresent ? 'circle-check' : 'clock', size: 16 });
  const fieldProps = { name: 'ritualBody', label: 'Your answer', multiline: true, maxlength: 800 };

  function postReply(event: SubmitEvent) {
    event.preventDefault();
    const clean = value.trim();
    if (!clean) return;
    entries = [...entries, { id: `r-${entries.length + 1}`, handle: 'You', body: clean, queued: true }];
    value = '';
    toast('Demo only: shown on this page, not sent to the Fireside.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{roomName} · {copy.title}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="ritual" data-screen-code="N11" data-ritual-state={ritualState}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{roomName} · {copy.scheduleLabel}</p>

    <section class="panel" aria-labelledby="n11-qs-h">
      <h2 id="n11-qs-h">Tonight's three questions</h2>
      <ol class="qs">
        {#each copy.openingQuestions as q (q)}
          <li>{q}</li>
        {/each}
      </ol>
      <p class="meta">
        <Icon {...modIconProps}/>
        <span>{modPresent ? 'Room moderator present: Mod_demo' : 'Waiting for room moderator'}</span>
      </p>
    </section>

    {#if ritualState === 'no_moderator'}
      <section class="panel" role="status" data-no-mod="true">
        <p><strong>{copy.noModNotice}</strong></p>
      </section>
    {:else if ritualState === 'upcoming'}
      <section class="panel" role="status">
        <p>{copy.upcomingNotice}</p>
      </section>
    {:else if ritualState === 'ended'}
      <section class="panel highlight" role="status" aria-live="polite">
        <p><strong>{copy.endedNotice}</strong></p>
        <div class="c24" data-c24="true">
          <p class="c24-h">{copy.didThatHelpHeading}</p>
          {#if helpedAnswer}
            <p class="meta">{copy.didThatHelpThanks}</p>
          {:else}
            <div class="row">
              {#each copy.didThatHelpOptions as opt (opt)}
                <button type="button" class="lk-btn sm ghost" onclick={() => (helpedAnswer = opt)}>{opt}</button>
              {/each}
            </div>
          {/if}
        </div>
      </section>
    {:else if !joined}
      <button type="button" class="lk-btn wide" data-action="n11.join" onclick={() => (joined = true)}>
        {copy.joinLabel}
      </button>
    {:else}
      <section class="panel" aria-label="Live ritual thread">
        <ol class="thread">
          {#each entries as e (e.id)}
            <li>
              <p class="who">@{e.handle}{#if e.queued} · Demo, not sent{/if}</p>
              <p class="body">{e.body}</p>
            </li>
          {/each}
        </ol>

        <form class="lk-form" onsubmit={postReply} novalidate>
          <Field bind:value {...fieldProps}/>
          <button type="submit" class="lk-btn wide" disabled={!mounted}>Send answer (demo)</button>
        </form>

        <button type="button" class="lk-btn ghost wide" data-action="n11.close" onclick={() => (closedLocal = true)}>
          {copy.closeLabel}
        </button>
      </section>
    {/if}

    <p class="meta">{copy.lead}</p>
    <p class="small"><a href="/?screen=room">Back to {roomName}</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .ritual { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .qs { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .thread { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .thread li { padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .who { margin: 0 0 4px; font-size: calc(13px * var(--lk-a)); font-weight: 700; color: var(--t-muted); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .c24 { display: flex; flex-direction: column; gap: 8px; }
  .c24-h { margin: 0; font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .meta { margin: 0; display: inline-flex; align-items: center; gap: 6px; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
