<!-- Batch 07 · MJ-34 Huddle awards [D].
     Built with LookPage and the kit (Toggle, Toaster, toast, Icon).
     Opt-in for every action; every opted-in man gets exactly one award (no winner, no counts);
     human-reviewed name pool only — AI never reads posts or picks an award (Δ185); Share mine only by his tap (C40).
     Reviewed 19 Dec: the award names were written by another AI and no person has reviewed them yet — the page says so.
     Comments stay on this page (demo) and say they were not posted. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { assignMonthlyHuddleAwards } from '$lib/crews-live.js';

  let { data } = $props();
  const crew = $derived(data.crew);
  const optedOutUrl = $derived(page.url.searchParams.get('optin') === '0');
  const shareIconProps = { name: 'share-2', size: 16 };

  let checked = $state(true);
  let hydratedOpt = false;
  let sensitiveOn = $state(false);
  let sharedMine = $state(false);
  let comments: Record<string, string[]> = $state({});
  // early-tap guard: Post waits until the page's code runs (tests/e2e/early-tap.spec.ts)
  let mounted = $state(false);
  onMount(() => { mounted = true; });
  let draftByHandle: Record<string, string> = $state({});

  $effect(() => {
    if (!hydratedOpt) {
      hydratedOpt = true;
      if (optedOutUrl) checked = false;
    }
  });

  const optInProps = {
    label: 'Take part in monthly huddle awards',
    detail: 'Opt-in for every step. Shown inside your huddle only — never ranked and no suggestion counts.'
  };

  const awardsResult = $derived(
    assignMonthlyHuddleAwards({
      optedInHandles: ['You', 'Member003_demo', 'Member005_demo'],
      sensitiveCrew: crew.sensitive,
      sensitiveAwardsEnabled: sensitiveOn
    })
  );

  async function shareMine(award: string) {
    const text = `${award} — shared from Men's Conference SA (no handle or tracking attached).`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'Monthly huddle award', text });
      } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Share cancelled
    }
    sharedMine = true;
    toast('Your phone’s share sheet opened (or the text was copied). Nothing was posted by MCSA.', { kind: 'info' });
  }

  function addComment(handle: string) {
    const line = (draftByHandle[handle] ?? '').trim();
    if (!line) return;
    comments = { ...comments, [handle]: [...(comments[handle] ?? []), line] };
    draftByHandle = { ...draftByHandle, [handle]: '' };
    toast('Demo only: shown on this page, not posted.', { kind: 'info' });
  }
</script>

<svelte:head><title>Huddle awards · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="awards" data-screen-code="MJ-34" data-awards-visible={checked && awardsResult.enabled ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Monthly huddle awards</h1>
    <p class="lede">Every opted-in brother gets exactly one award — no winner, no ranking, and no counts shown.</p><!-- Δ185 -->

    <section class="panel">
      <Toggle bind:checked {...optInProps}/>
      <!-- ⟦UNREVIEWED⟧ --><p class="meta">These award names still need a person's review before real use. AI never reads posts or chooses anyone's award.</p>
    </section>

    {#if !checked}
      <section class="panel" role="status">
        <p class="body">You opted out of monthly huddle awards. Switch back on above any time.</p>
      </section>
    {:else if !awardsResult.enabled}
      <section class="panel" role="status">
        <p class="body">Awards stay off by default in sensitive-theme crews unless the crew chooses to turn them on.</p>
        <button type="button" class="lk-btn ghost wide" onclick={() => (sensitiveOn = true)}>
          Turn on huddle awards for this crew
        </button>
      </section>
    {:else}
      <a class="lk-btn wide" href="/crews/{crew.id}/awards/suggest">Suggest awards privately</a>

      <ul class="list" aria-label="This month's huddle awards">
        {#each awardsResult.assignments as item (item.handle)}
          <li class="panel" data-award-for={item.handle}>
            <p class="who">{item.handle === 'You' ? 'Your award' : `@${item.handle}`}</p>
            <p class="award-title">{item.award}</p>

            {#if item.handle === 'You'}
              <button
                type="button"
                class="lk-btn sm"
                data-action="mj34.shareMine"
                onclick={() => shareMine(item.award)}
              >
                <Icon {...shareIconProps}/> <span>{sharedMine ? 'Share card ready' : 'Share mine'}</span>
              </button>
            {/if}

            {#if (comments[item.handle] ?? []).length > 0}
              <ul class="cmts">
                {#each comments[item.handle] as c (c)}
                  <li>{c}</li>
                {/each}
              </ul>
            {/if}

            <div class="cmt-row">
              <label class="sr-only" for="cmt-{item.handle}">Comment on {item.handle}'s award</label>
              <input
                id="cmt-{item.handle}"
                maxlength={160}
                placeholder="Add an optional comment…"
                bind:value={draftByHandle[item.handle]}
              />
              <button type="button" class="lk-btn sm ghost" disabled={!mounted} onclick={() => addComment(item.handle)}>
                Post
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}

    <p class="small"><a href="/crews/{crew.id}/huddle">Back to weekly huddle</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .awards { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 700; }
  .award-title { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.25 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .panel button.lk-btn { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; }
  .cmts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: calc(14px * var(--lk-a)); }
  .cmts li { padding: 6px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .cmt-row { display: flex; gap: 8px; align-items: center; }
  .cmt-row input { flex: 1; min-width: 0; min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 400 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
