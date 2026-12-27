<!-- N97 Pass it down. F2 (22 Dec 2026): real, from GET /api/pass-it-down. Questions newest first; an answer is a reply, so
     it has every reply's rules. Only the man who asked can say an answer helped; the mark shows to the two of them alone.
     G106 (docs/design/fire-2026-12-25): the newest question is large, answers are open rows under it. Only the look; words, order and rules are as they were. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import walls from '../../../config/walls.v0.json';
  import { refForContent } from '$lib/client-ref.js';
  import { reply, whyNot, ago } from '$lib/post-client';
  import { ask, loadQuestions, markHelpful, type Page, type Question } from '$lib/walls-client';

  const copy = CREWS_COMMUNITY.n97;
  let got = $state<Page<Question> | null>(null);
  let value = $state('');
  let askError = $state('');
  let busy = $state('');
  let refFor = refForContent();
  /** his answers not sent yet, by question, so starting another or a reload of the list never loses one */
  let drafts = $state<Record<string, { text: string; error: string; refFor: ReturnType<typeof refForContent> }>>({});
  let open = $state(false);
  let about = $state<{ id: string; handle: string } | null>(null);

  async function load() { got = null; got = await loadQuestions(fetch); }
  let mounted = $state(false); // early-tap guard: before this code runs, Post would reload the page and lose his words
  onMount(() => { mounted = true; void load(); });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const body = value.trim();
    askError = body.length < 8 ? 'Write your question first, in a few words.' : '';
    if (askError) return;
    busy = 'ask';
    const r = await ask(fetch, { body, clientRef: refFor(body) });
    busy = '';
    if (!r.ok) { askError = whyNot('Your question was not posted. It is still here.', r.reason); return; }
    refFor = refForContent(); value = '';
    carryHelp(body); // the list is fetched again, and the form with it
    toast('Your question is up.', { kind: 'done' });
    await load();
  }

  let answered = $state<Record<string, string>>({}); // so help stays offered after heavy words went
  async function answer(event: SubmitEvent, q: Question) {
    event.preventDefault();
    const a = drafts[q.id];
    if (!a || busy) return;
    const text = a.text.trim();
    if (!text) { a.error = 'Write your answer first.'; return; }
    busy = 'answer';
    const r = await reply(fetch, { id: q.id, roomId: walls.passdown.id }, text, a.refFor(text));
    busy = '';
    if (!r.ok) { a.error = whyNot('Your answer was not posted. It is still here.', r.reason); return; }
    q.answers.push({ id: String(r.body.postId), handle: 'You', grootman: false, body: text, at: new Date().toISOString(), edited: false, mine: true, helpful: false });
    delete drafts[q.id]; answered[q.id] = text;
    toast('Your answer is up.', { kind: 'done' });
  }

  async function mark(a: Question['answers'][number]) {
    if (busy) return;
    busy = a.id;
    const on = !a.helpful, r = await markHelpful(fetch, a.id, on);
    busy = '';
    if (r.ok) a.helpful = on; else toast(whyNot("That didn't save.", r.reason), { kind: 'error' });
  }

  async function loadMore() {
    if (got?.state !== 'ok' || !got.more || busy) return;
    busy = 'more';
    const r = await loadQuestions(fetch, got.more);
    busy = '';
    if (r.state === 'ok') got = { ...got, items: [...got.items, ...r.items], more: r.more };
    else toast("Couldn't get more questions. Try again.", { kind: 'error' });
  }
  const report = (id: string, handle: string) => { about = { id, handle }; open = true; };
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="pid lk-open" data-screen-code="N97" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      <form class="lk-form" onsubmit={submit} novalidate>
        <Field bind:value name="askQuestion" label={copy.askLabel} hint={copy.askHint} multiline maxlength={walls.passdown.maxLength} error={askError || undefined}/>
        <HeavyOffer text={value}/>
        <button type="submit" class="lk-btn wide" disabled={!mounted || busy === 'ask'}>{busy === 'ask' ? 'Posting…' : copy.askSubmit}</button>
      </form>
      {#if got.items.length === 0}<EmptyState icon="handshake" text="No questions yet. Ask the first one."/>{/if}
      {#each got.items as q, i (q.id)}
        <article class="question" class:first={i === 0 && q.body.length <= 140} data-question={q.id}>
          <p class="who">{q.mine ? 'You' : q.handle} · <time datetime={q.at}>{ago(q.at)}</time>{#if q.edited}{' · Edited'}{/if}</p>
          <h2>{q.body}</h2>
          {#if q.answers.length}
            <ol>
              {#each q.answers as a (a.id)}
                <li data-answer={a.id}>
                  <p class="who">{a.mine ? 'You' : a.handle}{#if a.grootman}{' · Grootman'}{/if} · <time datetime={a.at}>{ago(a.at)}</time>{#if a.edited}{' · Edited'}{/if}</p>
                  <p class="body">{a.body}</p>
                  {#if q.mine && !a.mine}
                    <button type="button" class="lk-act" data-action="n97.helpful" aria-pressed={a.helpful} onclick={() => mark(a)}><Icon name="handshake" size={18}/> {a.helpful ? copy.helpfulDone : copy.helpfulLabel}</button>
                  {:else if a.mine && a.helpful}<p class="who">He says this helped him.</p>{/if}
                  {#if !a.mine}<button type="button" class="quiet" onclick={() => report(a.id, a.handle)}>Report {a.handle}'s answer</button>{/if}
                </li>
              {/each}
            </ol>
          {:else}<p class="who">No answers yet.</p>{/if}
          {#if answered[q.id]}<HeavyOffer text={answered[q.id]} verb={null}/>{/if}
          {#if drafts[q.id]}
            <form class="lk-form" onsubmit={(e) => answer(e, q)} novalidate>
              <Field bind:value={drafts[q.id].text} name="answer" label="Your answer" hint="Say what worked for you." multiline maxlength={2000} error={drafts[q.id].error || undefined}/>
              <HeavyOffer text={drafts[q.id].text}/>
              <button type="submit" class="lk-btn wide" disabled={busy === 'answer'}>{busy === 'answer' ? 'Posting…' : 'Post answer'}</button>
            </form>
          {:else if q.open && !q.mine}<button type="button" class="go" data-action="n97.answer" onclick={() => { drafts[q.id] = { text: '', error: '', refFor: refForContent() }; }}>Answer him</button>{/if}
          <div class="row">
            <a class="quiet" href="/posts/{q.id}">{q.moreAnswers ? 'See all answers' : q.mine ? 'Edit or delete' : 'Open'}</a>
            {#if !q.mine}<button type="button" class="quiet" onclick={() => report(q.id, q.handle)}>Report</button>{/if}
          </div>
        </article>
      {/each}
      {#if got.more}<button type="button" class="lk-btn ghost wide" disabled={busy === 'more'} onclick={loadMore}>{busy === 'more' ? 'Getting more…' : 'Show older questions'}</button>{/if}
      <p class="who">{copy.helpfulNote}</p>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="Pass it down" retry={load}/>
    {/if}
    <a class="quiet" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>
{#if about}{#key about.id}<ReportSheet bind:open kind="post" ref={about.id} targetHandle={about.handle}/>{/key}{/if}
<Toaster/>

<style>
  .pid { display: flex; flex-direction: column; gap: var(--rel-md); }
  .question { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .first { padding-top: 28px; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
  h2 { margin: 0; font: 500 min(calc(26px * var(--lk-a)), 11vw) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); white-space: pre-wrap; overflow-wrap: anywhere; }
  .first h2 { font-size: min(calc(40px * var(--lk-a)), 13vw); line-height: 1.06; text-wrap: balance; }
  ol { list-style: none; margin: 0; padding: 0 0 0 18px; } /* his answers sit in from the question, so the next question is easy to find */
  li { padding: 12px 0; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); font-weight: 600; overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(17px * var(--lk-a)); line-height: 1.45; color: var(--t-text); white-space: pre-wrap; overflow-wrap: anywhere; }
  .row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; }
  .quiet { min-height: 48px; min-width: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; justify-content: flex-start; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; cursor: pointer; }
</style>
