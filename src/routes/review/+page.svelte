<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  // Reviewer surface: plain copy, no kasi voice. Never shows a tier; the man himself is
  // never told he was "flagged" — that word appears nowhere he can see.
  let { data, form } = $props();
  const DONE: Record<string, string> = { professional: 'Recorded. A request is in the on-call queue. That does not mean anyone has taken it yet.', invite: 'Recorded. It waits with the on-call team, who can ask him first.',
    refer: 'Recorded with this post. Nothing was sent to him.', waiting: 'Recorded. It comes back here when it is time.', none: 'Recorded: no action needed.' };
  const opened = $derived('why=' + encodeURIComponent(data.why)), stay = $derived(opened + (data.here && '&after=' + data.here)); // F288: a decision leaves him where he was
</script>

{#snippet rest(where: string)}
  {#if data.before || data.next}<nav aria-label="More of this queue, {where}">
    {#if data.next}<a href="?{opened}&after={data.next}">See the next {Math.min(50, data.total - data.before - data.items.length)}</a>{/if}
    {#if data.before}<a href="?{opened}">Back to the longest waiting</a>{/if}
  </nav>{/if}
{/snippet}

<svelte:head><title>Distress review queue</title></svelte:head>

<HelpLink />

<main class="native" data-screen-code="PR-10">
  <h1>Distress review queue</h1>
  <p class="demo">Demo data — prototype build. The word list and this handling are unsigned by a clinician, a GBV-sector reviewer and a lawyer.</p>

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if form?.message}<p class="note" role="alert">{form.message}</p>{/if}
    {#if form?.done}<p class="note" role="status">{DONE[form.done]}</p>{/if}
    {#if data.later}<p class="cats">{data.later === 1 ? '1 more comes' : `${data.later} more come`} back later, at the time a reviewer chose.</p>{/if}
    {#if data.items.length === 0}<p class="empty">Nothing waiting.</p>
    {:else}<p data-waiting>{data.next || data.before ? `Showing ${data.before + 1} to ${data.before + data.items.length} of ${data.total} waiting` : `${data.total} waiting`}, longest waiting first.</p>{/if}
    {@render rest('top')}
    {#each data.items as item (item.id)}
      {@const mine = form?.failed === item.id ? form : null}
      <article class="item" data-legal-open={item.legalOpen}>
        {#if item.legalOpen}<p class="legal" role="note">{data.legalOpenBanner}</p>{/if}
        <p class="meta">{new Date(item.at).toLocaleString()} · {item.post?.handle ?? 'unknown'}{item.post?.is_demo ? ' · demo post' : ''}</p>
        {#if item.post?.held}<p class="cats">This was never published. He wrote it while his account was waiting to be deleted, and he was told it was not posted. Only this queue holds it, until it is decided.</p>
        {:else if item.post?.deleted}<p class="cats">He has deleted this post. Only this queue still holds it, until it is decided.</p>{/if}
        {#each item.post?.before ?? [] as old, i}<p class="cats">What it said before change {i + 1}:</p><p class="body">{old}</p>{/each}
        {#if item.post?.before.length}<p class="cats">What it says now:</p>
        {:else if item.post?.changed}<p class="cats">He has changed these words since they were flagged. Ask a moderator what it said before you decide.</p>{/if}
        <p class="body">{item.post?.body ?? '(post no longer available)'}</p>
        <p class="cats">Pre-sorted as: {item.categories.join(', ')} — a word-list match, not a judgement. You decide.</p>
        <p class="only">Nobody tells him that a word list matched. This queue cannot hide, remove or penalise a post.</p>
        {#if item.back}<p class="cats"><b>Back after waiting.</b></p>
          {#if form?.noteOf === item.id}<p class="cats">The reviewer wrote:</p><p class="body">{form.note}</p>
          {:else if item.hasNote}<form method="POST" action="?/note&{stay}"><input type="hidden" name="id" value={item.id} /><button>Read what the reviewer wrote (logged)</button></form>{/if}{/if}
        <form method="POST" action="?/decide&{stay}">
          <input type="hidden" name="id" value={item.id} />
          <fieldset>
            <legend>What happens now?</legend>
            <label class="pick"><input type="radio" name="outcome" value="professional" required checked={mine?.outcome === 'professional'} /> Bring in a professional</label>
            <div class="more" role="radiogroup" aria-label="How urgent is it?">
              <label class="pick"><input type="radio" name="tier" value="1" /> Tier 1: he may be in danger now</label>
              <label class="pick"><input type="radio" name="tier" value="2" /> Tier 2: serious, not right now</label>
            </div>
            {#if data.choices?.invite}<label class="pick"><input type="radio" name="outcome" value="invite" checked={mine?.outcome === 'invite'} /> Invite him to talk</label>
            {:else}<p class="cats">"Invite him to talk" is switched off until a clinician and a lawyer have signed it.</p>{/if}
            {#if data.choices?.services.length}
              <label class="pick"><input type="radio" name="outcome" value="refer" checked={mine?.outcome === 'refer'} /> Refer to a service</label>
              <label class="more">Which service?<select name="service"><option value="">Pick one</option>{#each data.choices.services as s (s.id)}<option value={s.id}>{s.name}</option>{/each}</select></label>
            {/if}
            <label class="pick"><input type="radio" name="outcome" value="waiting" checked={mine?.outcome === 'waiting'} /> Waiting, follow up later</label>
            <label class="more">In how many hours?<input type="number" name="hours" min={data.choices?.hours.min} max={data.choices?.hours.max} step="1" inputmode="numeric" /></label>
            <label class="pick"><input type="radio" name="outcome" value="none" checked={mine?.outcome === 'none'} /> No action needed</label>
          </fieldset>
          <label for="reason-{item.id}">Why? (needed for "No action needed"; staff only)</label>
          <textarea id="reason-{item.id}" name="reason" rows="2" maxlength={data.choices?.maxLetters}>{mine?.reason ?? ''}</textarea>
          <button>Record</button>
        </form>
      </article>
    {/each}
    {@render rest('bottom')}
  {/if}
  <AppLink />
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .why { display: flex; flex-direction: column; gap: 8px; }
  label { font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  .empty { color: var(--muted); }
  nav { display: flex; flex-wrap: wrap; gap: 0 20px; }
  nav a { min-height: 48px; display: inline-flex; align-items: center; color: var(--ink); font-weight: 700; }
  [data-waiting] { margin: 0; }
  .item { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .legal { margin: 0; padding: 10px 12px; border: 2px solid var(--ink); border-radius: 10px; font-weight: 700; font-size: 13.5px; background: var(--paper); }
  .item form { display: flex; flex-direction: column; gap: 8px; }
  fieldset { border: 1px solid var(--line); border-radius: 12px; padding: 4px 12px 8px; margin: 0; min-width: 0; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; color: var(--ink); }
  .pick input { flex: none; width: 24px; height: 24px; min-height: 0; margin: 0; }
  .more { margin-left: 36px; display: flex; flex-direction: column; gap: 4px; }
  textarea, select, .more input[type='number'] { min-height: 48px; border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; font: inherit; font-size: 16px; background: var(--white); color: var(--ink); min-width: 0; width: 100%; box-sizing: border-box; }
  .note { margin: 0; padding: 10px 12px; border-radius: 10px; background: var(--wash); color: var(--ink); }
  .meta, .cats, .only { margin: 0; font-size: 12.5px; color: var(--muted); }
  .body { margin: 0; font-size: 16px; }
</style>
