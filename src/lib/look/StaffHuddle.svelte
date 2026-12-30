<!-- F203: one page for the four staff huddles (GM-48, PR-53, X-42 and the moderators' one). ⟦COPY-UNREVIEWED⟧ except the purpose line, which is the
     operator's. The monthly question is optional; who skipped or did not answer is shown to nobody. He taps to see new words: no polling. -->
<script lang="ts">
  import type { SubmitFunction } from '$app/forms';
  import { enhance } from '$lib/enhance';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import { refForContent } from '$lib/client-ref.js';
  import { WHEN } from '$lib/sa-time';

  interface Word { id: string; who: string; as: string; body: string | null; at: string; mine: boolean; round: string | null; down: 'self' | 'other' | null }
  interface Data { huddle: string; title: string; who: string; purpose: string; longest: number; words: Word[]; older: string | null; paged: boolean; round: { question: string; skipped: boolean; answered: boolean } | null; back: { href: string; label: string }; other: { href: string; label: string } }
  let { data, form }: { data: Data; form: { message?: string; done?: string; body?: string; round?: boolean } | null } = $props();
  // svelte-ignore state_referenced_locally
  let words = $state(form?.round ? '' : form?.body ?? ''), answer = $state(form?.round ? form?.body ?? '' : '');
  let busy = $state(''), cut = $state(''), old = $state(false), waiting = $state<Waiting>();
  const ref = refForContent();
  const send = (which: string): SubmitFunction => ({ formData, action, cancel }) => {
    if (busy) return cancel();
    busy = which; cut = ''; old = true; // what the last press said is not about this one
    const body = formData.get('body'), r = body === null ? undefined : ref(which, body);
    if (r) formData.set('ref', r);
    return async ({ result, update }) => {
      // F498: no answer, or a fault there: kept on his phone, and it goes once. A clear no (he serves here no more) is never kept
      const none = result.type === 'error' && !(result.status && result.status < 500), kept = none && which !== 'skip' && (r || which !== 'say' && which !== 'round') && await waiting?.keep(which === 'say' ? 'your words to the huddle' : which === 'round' ? 'your answer to the month’s question' : 'taking words down', r ? 'huddle:' + r : 'down:' + which, action, formData);
      if (kept) { if (which === 'say') words = ''; if (which === 'round') answer = ''; }
      else if (result.type === 'error') cut = which === 'say' || which === 'round' ? "MCSA didn't answer, so it may not be sent. Your words are still here." : "MCSA didn't answer. Look again before you try once more.";
      else { await update({ reset: false }); old = false; if (result.type === 'success') { if (which === 'say') words = ''; if (which === 'round') answer = ''; } }
      busy = '';
    };
  };
</script>

<svelte:head><title>{data.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="sh" data-screen-code={data.huddle === 'grootmen' ? 'GM-48' : data.huddle === 'pros' ? 'PR-53' : data.huddle === 'all' ? 'X-42' : 'N59'} data-huddle={data.huddle}>
  <h1>{data.title}</h1>
  <p class="lede">{data.purpose}</p>
  <p><strong>No names or details that could point to a man.</strong> {data.who} It is not watched live.</p>
  {#if cut || (form?.message && !old)}<p role="alert"><strong>{cut || form?.message}</strong></p>{:else if form?.done && !old}<p role="status"><strong>{form.done}</strong></p>{/if}

  <Waiting bind:this={waiting} href={page.url.pathname} back={(j) => { const f = new Map(j.fields), b = f.get('body'); if (!b) return; if (f.has('round')) answer = answer ? `${b}\n${answer}` : b; else words = words ? `${b}\n${words}` : b; }} />

  {#if data.round && !data.paged}
    <section aria-labelledby="sh-r" data-round={data.round.answered ? 'answered' : data.round.skipped ? 'skipped' : 'open'}>
      <h2 id="sh-r">This month's question</h2>
      {#if data.round.answered}<p>You answered this month's question. Thank you.</p>
      {:else if data.round.skipped}
        <p>You skipped this month. Only you can see that.</p>
        <form method="POST" action="?/skip" use:enhance={send('skip')}><input type="hidden" name="on" value="no" /><button class="lk-btn ghost wide" disabled={busy === 'skip'}>Show me the question</button></form>
      {:else}
        <p>{data.round.question}</p>
        <p class="small">Only if you want to. Your answer shows in the huddle under your username. Nobody sees who skips.</p>
        <form method="POST" action="?/say" use:enhance={send('round')}>
          <input type="hidden" name="round" value="yes" />
          <label>Your answer <textarea name="body" rows="3" maxlength={data.longest} required bind:value={answer}></textarea></label>
          <HeavyOffer text={answer} />
          <button class="lk-btn wide" disabled={busy === 'round'}>{busy === 'round' ? 'Sending…' : 'Send my answer'}</button>
        </form>
        <form method="POST" action="?/skip" use:enhance={send('skip')}><button class="lk-btn ghost wide" disabled={busy === 'skip'}>Skip this month</button></form>
      {/if}
    </section>
  {/if}

  {#if !data.paged}
    <section aria-labelledby="sh-s">
      <h2 id="sh-s">Say something</h2>
      <form method="POST" action="?/say" use:enhance={send('say')}>
        <label>To the huddle <textarea name="body" rows="3" maxlength={data.longest} required bind:value={words}></textarea></label>
        <HeavyOffer text={words} />
        <button class="lk-btn wide" disabled={busy === 'say'}>{busy === 'say' ? 'Sending…' : 'Send to the huddle'}</button>
      </form>
    </section>
  {/if}

  <section aria-labelledby="sh-w">
    <h2 id="sh-w">{data.paged ? 'Older words' : 'What was said'}</h2>
    <a class="lk-btn ghost wide" href={page.url.pathname} data-sveltekit-reload>{data.paged ? 'Go to the newest' : 'See new words'}</a>
    <ol>
      {#each data.words as w (w.id)}
        <li data-word={w.id}>
          <p class="small"><strong>{w.mine ? 'You' : w.who}</strong>{data.huddle === 'all' ? ` · ${w.as}` : ''} · {WHEN.format(new Date(w.at))}</p>
          {#if w.body === null}<p>{w.down === 'self' ? (w.mine ? 'You took this down.' : 'He took this down.') : w.mine ? 'Someone in the huddle took this down because it could point to a man. The words are erased.' : 'Taken down.'}</p>
          {:else}
            {#if w.round}<p class="small">On the question: {w.round}</p>{/if}
            <p class="words">{w.body}</p>
            <details><summary aria-label="Take this down: what {w.mine ? 'you' : w.who} said">Take this down</summary>
              <p>{w.mine ? 'Your words are erased for everyone.' : 'Do this if it could point to a man. The words are erased for everyone and he is told why here. Your name is not shown to him.'}</p>
              <form method="POST" action="?/down" use:enhance={send(w.id)}><input type="hidden" name="id" value={w.id} /><button class="lk-btn ghost wide" disabled={busy === w.id} aria-label="Erase the words {w.mine ? 'you' : w.who} said">Erase the words</button></form>
            </details>
          {/if}
        </li>
      {:else}<li><p>{data.paged ? 'Nothing older.' : 'Nobody has said anything yet.'}</p></li>{/each}
    </ol>
    {#if data.older}<a class="lk-btn ghost wide" href="?before={encodeURIComponent(data.older)}">Older words</a>{/if}
  </section>

  <section aria-labelledby="sh-h">
    <h2 id="sh-h">If it sits heavy</h2>
    <p>You never have to talk about hard work here. <a href="/help" data-sveltekit-reload>Open the help options</a></p>
    <p>A support line outside MCSA, only for people who serve, is not set up yet.</p>
  </section>
  <p><a href={data.other.href}>{data.other.label}</a></p>
  <p><a href={data.back.href} data-sveltekit-reload>{data.back.label}</a></p>
</main>
</LookPage>

<style>
  .sh, section, form { display: flex; flex-direction: column; gap: 14px; }
  section { margin: 0; padding-top: 18px; border-top: 1px solid var(--t-line); }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .words { white-space: pre-wrap; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  main h2 { margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-text); font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
  label { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; min-height: 96px; padding: 12px; font: inherit; font-weight: 400; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); }
  ol { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-top: 1px solid var(--t-line); }
  li:first-child { border-top: 0; }
  summary { display: flex; align-items: center; min-height: 48px; cursor: pointer; font-size: calc(14px * var(--lk-a)); text-decoration: underline; }
  details form, details p { margin-bottom: 8px; }
</style>
