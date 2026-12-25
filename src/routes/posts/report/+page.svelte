<!-- Batch 06 · N9 Report a post or reply standalone route [D].
     Strict two-queue split: "I'm worried about him" routes straight to /worried (MJ-14), NEVER to enforcement.
     It files a real report (src/lib/report-client.ts, F30). It needs the post's id (?post=…&room=…); opened without one, it
     says how to report instead of pretending. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import KeptWords from '$lib/look/KeptWords.svelte';
  import { fileReport } from '$lib/report-client';
  import { reportOutcome } from '$lib/safety-tools.js';
  import { POSTS_RALLY_WINS, validateReportSubmission } from '$lib/posts-rally-wins.js';

  const copy = POSTS_RALLY_WINS.n9;
  const icon18 = { size: 18 };
  const postId = $derived((page.url.searchParams.get('post') ?? '').trim().slice(0, 64));
  const roomId = $derived((page.url.searchParams.get('room') ?? '').trim().slice(0, 32) || null);
  const targetHandle = $derived((page.url.searchParams.get('handle') ?? '').trim().slice(0, 24));

  let category = $state('');
  let value = $state('');
  let keeper = $state<ReturnType<typeof KeptWords>>(); // F126: an unsent note stays on his phone, one per post
  let errorText = $state('');
  let sendError = $state('');
  let submitted = $state(''), waits = $state(false);
  let busy = $state(false);
  let mounted = $state(false);
  onMount(() => { mounted = true; });

  const fieldProps = $derived({
    name: 'reportNote',
    label: copy.noteLabel,
    multiline: true,
    maxlength: POSTS_RALLY_WINS.maxNoteLength,
    error: errorText || undefined
  });

  function pickCategory(id: string) {
    category = id;
    errorText = '';
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    errorText = '';
    sendError = '';
    const check = validateReportSubmission({ category, note: value });
    if (!check.ok) {
      errorText = 'Pick the rule break that fits best above.';
      return;
    }
    const label = copy.categories.find((c) => c.id === check.category)?.label ?? check.category;
    const reason = (check.note ? `${label}: ${check.note}` : label).slice(0, 300); // the longest label and a full note fit
    busy = true;
    const r = await fileReport(fetch, 'post', postId, roomId, reason).catch(() => reportOutcome('refused', ''));
    busy = false;
    if (r.state === 'sent' || r.state === 'waits') { await keeper?.sent(); submitted = r.line; waits = r.state === 'waits'; }
    else sendError = r.line;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="report-page" data-screen-code="N9">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <aside class="panel" aria-labelledby="n9-worry-h">
      <h2 id="n9-worry-h">{copy.worrySplitHeading}</h2>
      <p class="meta">{copy.worrySplitBody}</p>
      <a class="lk-btn ghost wide" href={targetHandle ? `/worried?handle=${encodeURIComponent(targetHandle)}` : '/worried'} data-action="n9.worried">
        <Icon name="heart-handshake" {...icon18}/> <span>{copy.worrySplitCta}</span>
      </a>
    </aside>

    {#if !postId}
      <section class="panel" role="status" data-report-state="no-post">
        <p><strong>Open this from the post you want to report.</strong> Use Report on that post in the feed or its Fireside; this page needs to know which post it is. Nothing has been sent.</p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else if submitted}
      <section class="panel" role="status" aria-live="polite" data-report-state={waits ? 'waits' : 'received'}>
        <p><strong>{submitted}</strong></p>
        {#if targetHandle}<a class="lk-btn ghost wide" href="/safety/block?handle={encodeURIComponent(targetHandle)}">Also block {targetHandle}?</a>{/if}
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSubmit} novalidate>
        <fieldset class="cats">
          <legend>What rule was broken?</legend>
          {#each copy.categories as c (c.id)}
            <button
              type="button"
              class="cat"
              aria-pressed={category === c.id}
              onclick={() => pickCategory(c.id)}
            >
              {c.label}
            </button>
          {/each}
        </fieldset>

        <Field bind:value {...fieldProps}/>
        {#if /^[a-z0-9_-]{1,64}$/i.test(postId)}<KeptWords bind:this={keeper} bind:value box={`report:${postId}`} max={POSTS_RALLY_WINS.maxNoteLength}/>{/if}
        {#if sendError}
          <p class="err" role="alert" data-report-state="failed">{sendError}</p>
        {/if}
        <button type="submit" class="lk-btn wide" disabled={!mounted || busy} aria-busy={busy}>
          {busy ? 'Sending…' : copy.submitLabel}
        </button>
      </form>
    {/if}
  </main>
</LookPage>

<style>
  .report-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel a.lk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .cats { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .cats legend { font-weight: 700; font-size: calc(15px * var(--lk-a)); padding: 0 0 8px; }
  .cat { min-height: 48px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .cat[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
