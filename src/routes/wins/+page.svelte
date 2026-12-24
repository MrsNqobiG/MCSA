<!-- Batch 06 · N96 Wins wall [D].
     Built with LookPage and the kit (Sheet, Field, SubmitButton, EmptyState, Toaster, toast, Icon).
     Real wins shared strictly by choice; never ranked, zero extra Man Power, hidden reaction counts (Δ133),
     topic filter + Clear filters, and "Share a win" sheet with deterministic heavy-words pre-sort.
     Reviewed 19 Dec: demo wins only; a shared win stays on this page (never reaches the server or its pre-sort) and is
     labelled "demo, not posted" rather than claiming it was shared. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Sheet, Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { DEMO_WINS, filterWinsWall, POSTS_RALLY_WINS, type WinItem } from '$lib/posts-rally-wins.js';

  const copy = POSTS_RALLY_WINS.n96;
  const icon16 = { size: 16 };
  const icon18 = { size: 18 };
  const shareTopics = copy.topics.filter((t) => t !== 'All');

  let topic = $state('All');
  let localWins: WinItem[] = $state([]);
  let reacted: Record<string, string> = $state({});
  let open = $state(false);
  let value = $state('');
  let newWinTopic = $state('Fatherhood');
  let newWinError = $state('');

  const allWins = $derived([...localWins, ...DEMO_WINS]);
  const filtered = $derived(filterWinsWall(allWins, { topic }));
  // his words leave the box when he sends, but the way to help stays on the page
  let heavySent = $state(false);
  const heavyWinDraft = $derived(hasHeavyWordsInText(value));

  const sheetProps = {
    title: 'Share a win',
    description: 'Shared strictly by your tap. Earns no extra Man Power.'
  };
  const winFieldProps = $derived({
    name: 'winText',
    label: 'What went well?',
    multiline: true,
    maxlength: 280,
    required: true,
    error: newWinError || undefined
  });
  const emptyProps = { icon: 'star', text: copy.emptyText };

  function openShare() {
    open = true;
  }

  function clearTopic() {
    topic = 'All';
  }

  function toggleReact(winId: string, kind: 'respect' | 'aweh') {
    reacted = { ...reacted, [winId]: reacted[winId] === kind ? '' : kind };
  }

  function shareWin(event: SubmitEvent) {
    event.preventDefault();
    newWinError = '';
    const clean = value.trim();
    if (!clean) {
      newWinError = 'Write a short win before sharing.';
      return;
    }
    localWins = [
      {
        id: `w-local-${localWins.length + 1}`,
        handle: 'You',
        topic: newWinTopic,
        at: 'Demo, not posted',
        text: clean,
        sharedByAuthor: true
      },
      ...localWins
    ];
    heavySent ||= hasHeavyWordsInText(clean);
    value = '';
    open = false;
    toast('Demo only: shown on this page, not posted.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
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
  <main class="wins" data-screen-code="N96" data-no-ranking="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if heavySent}{@render heavyCard()}{/if}

    <button type="button" class="lk-btn wide" data-action="n96.shareWin" onclick={openShare}>
      <Icon name="star" {...icon18}/> <span>{copy.shareWinCta}</span>
    </button>

    <div class="topics" role="group" aria-label="Filter wins by topic">
      {#each copy.topics as t (t)}
        <button type="button" class="t-chip" aria-pressed={topic === t} onclick={() => (topic = t)}>
          {t}
        </button>
      {/each}
    </div>

    {#if filtered.hasFilter}
      <button type="button" class="lk-btn ghost wide" data-action="n96.clear" onclick={clearTopic}>
        {copy.clearFiltersLabel}
      </button>
    {/if}

    {#if filtered.items.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
        {#if filtered.hasFilter}
          <button type="button" class="lk-btn ghost wide" onclick={clearTopic}>
            {copy.clearFiltersLabel}
          </button>
        {/if}
      </section>
    {:else}
      <ul class="list" aria-label="Shared wins">
        {#each filtered.items as w (w.id)}
          <li class="panel win-card">
            <p class="who">@{w.handle} · {w.topic} · {w.at}</p>
            <p class="body">{w.text}</p>
            <div class="react-row">
              <button
                type="button"
                class="r-btn"
                aria-pressed={reacted[w.id] === 'respect'}
                onclick={() => toggleReact(w.id, 'respect')}
              >
                <Icon name="flame" {...icon16}/> <span>{copy.respectLabel}</span>
              </button>
              <button
                type="button"
                class="r-btn"
                aria-pressed={reacted[w.id] === 'aweh'}
                onclick={() => toggleReact(w.id, 'aweh')}
              >
                <Icon name="handshake" {...icon16}/> <span>{copy.awehLabel}</span>
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}

    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<Sheet bind:open {...sheetProps}>
  <form class="lk-form" onsubmit={shareWin} novalidate>
    <fieldset class="pick-topic">
      <legend>Topic</legend>
      <div class="topics">
        {#each shareTopics as st (st)}
          <button
            type="button"
            class="t-chip"
            aria-pressed={newWinTopic === st}
            onclick={() => (newWinTopic = st)}
          >
            {st}
          </button>
        {/each}
      </div>
    </fieldset>

    <Field bind:value {...winFieldProps}/>

    {#if heavyWinDraft}{@render heavyCard()}{/if}

    <button type="submit" class="lk-btn wide" disabled={!mounted}>Share to Wins wall</button>
  </form>
</Sheet>
<Toaster/>

<style>
  .wins { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .wins > button.lk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .topics { display: flex; flex-wrap: wrap; gap: 8px; }
  .t-chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .t-chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
  .react-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .r-btn { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .r-btn[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .pick-topic { border: 0; padding: 0; margin: 0; }
  .pick-topic legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
