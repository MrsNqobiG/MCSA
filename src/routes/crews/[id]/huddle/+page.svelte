<!-- Batch 07 · N90 Crew huddle [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast).
     Shows who opens in advance (Δ086), three opening questions, crew-goal check-in, text thread,
     privacy-safe .ics calendar download (Δ147), guide's close -> C24 Did-that-help, 15-min Man Power note (Δ145).
     Reviewed 19 Dec: demo only — answers stay on this page and say they were not sent; no fake "saved ahead" claim. 
     The .ics download was removed: the shared helper needs a real start time and these demo items have none, so a
     file could only carry an invented time. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { HUDDLE_OPENING_QUESTIONS, resolveHuddleOpener } from '$lib/crews-live.js';

  type HuddleMsg = { id: string; handle: string; at: string; body: string };

  let { data } = $props();
  const crew = $derived(data.crew);
  const absentParam = $derived(page.url.searchParams.get('absent') ?? '');
  const rawState = $derived(page.url.searchParams.get('state') ?? 'live');

  const opener = $derived(
    resolveHuddleOpener({
      guideHandle: 'Member003_demo',
      backupHandle: 'GrootmanSipho_demo',
      nextRotaHandle: 'Member005_demo',
      guideAbsent: absentParam === 'guide' || absentParam === 'both',
      backupAbsent: absentParam === 'both'
    })
  );

  let closedLocal = $state(false);
  let helpedAnswer = $state('');
  let value = $state('');
  let messages: HuddleMsg[] = $state([
    { id: 'hd-1', handle: 'Member003_demo', at: '19:01', body: 'Welcome brothers. Take two minutes and answer whichever question fits your week.' }
  ]);

  const effectiveState = $derived(closedLocal ? 'ended' : rawState);
  // his words leave the box when he sends, but the way to help stays on the page
  let heavySent = $state(false);
  const heavyDraft = $derived(heavySent || hasHeavyWordsInText(value));
  const fieldProps = {
    name: 'huddleAnswer',
    label: 'Share with tonight’s huddle',
    hint: 'Nobody gets messages here yet: this huddle is only an example. The guide is a peer or grootman, never a counsellor.',
    multiline: true,
    maxlength: 800
  };
  const c24Options = ['Yes', 'A bit', 'Not really'];


  function postAnswer(event: SubmitEvent) {
    event.preventDefault();
    const clean = value.trim();
    if (!clean) return;
    messages = [...messages, { id: `hd-local-${messages.length + 1}`, handle: 'You', at: 'Demo, not sent', body: clean }];
    heavySent ||= hasHeavyWordsInText(clean);
    value = '';
    toast('Demo only: shown on this page, not sent to the huddle.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>Weekly huddle · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="huddle" data-screen-code="N90" data-huddle-state={effectiveState}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Weekly huddle</h1>
    <p class="lede">{crew.name} · {crew.time}</p>

    <section class="panel" aria-label="Who opens today">
      <p class="lk-label">Opening today</p><!-- Δ086 -->
      <p class="body" data-opener="true">
        <strong>@{opener.openerHandle}</strong> · {opener.openerRole}
      </p>
      <p class="meta">
        Showing up counts toward Man Power after {opener.countsForManPowerAfterMinutes} minutes present (if you have Man Power on).<!-- Δ145 -->
      </p>
    </section>

    <section class="panel" aria-labelledby="n90-qs-h">
      <h2 id="n90-qs-h">Three opening questions</h2>
      <ol class="qs">
        {#each HUDDLE_OPENING_QUESTIONS as q (q)}
          <li>{q}</li>
        {/each}
      </ol>
      <a class="inline-link" href="/crews/{crew.id}/goal">Check in on this week's crew goal</a>
    </section>

    {#if effectiveState === 'upcoming'}
      <section class="panel" role="status">
        <p class="body">Huddle starts at {crew.time}.</p>
      </section>
    {:else if effectiveState === 'ended'}
      <section class="panel" role="status" aria-live="polite">
        <p class="body"><strong>Huddle closed.</strong> Thanks for showing up for the brothers tonight.</p>
        <div class="c24" data-c24="true">
          <p class="c24-h">Did that help? (optional)</p>
          {#if helpedAnswer}
            <p class="meta">Thanks for letting us know.</p>
          {:else}
            <div class="row">
              {#each c24Options as opt (opt)}
                <button type="button" class="lk-btn sm ghost" onclick={() => (helpedAnswer = opt)}>{opt}</button>
              {/each}
            </div>
          {/if}
        </div>
        <a class="lk-btn ghost wide" href="/crews/{crew.id}/awards">Monthly huddle awards</a>
      </section>
    {:else}
      <section class="panel" aria-label="Huddle text thread">
        <ol class="thread">
          {#each messages as m (m.id)}
            <li class="msg">
              <p class="who">@{m.handle} · {m.at}</p>
              <p class="body">{m.body}</p>
            </li>
          {/each}
        </ol>

        <form class="lk-form" onsubmit={postAnswer} novalidate>
          <Field bind:value {...fieldProps}/>
          {#if heavyDraft}
            <aside class="heavy-offer" data-plain="" aria-label="Help is available">
              <p>Those words sound heavy. Real human help is one tap away right now.</p>
              <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
            </aside>
          {/if}
          <button type="submit" class="lk-btn wide" disabled={!mounted}>Post to huddle (demo)</button>
        </form>

        <button type="button" class="lk-btn ghost wide" data-action="n90.close" onclick={() => (closedLocal = true)}>
          Guide's close
        </button>
      </section>
    {/if}

    <p class="small"><a href="/crews/{crew.id}">Back to {crew.name}</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .huddle { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel button.lk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .qs { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .inline-link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; font-size: calc(14.5px * var(--lk-a)); }
  .thread { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .msg { padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; gap: 4px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); font-weight: 700; color: var(--t-muted); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .c24 { display: flex; flex-direction: column; gap: 8px; }
  .c24-h { margin: 0; font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
