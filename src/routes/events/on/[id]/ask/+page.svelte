<!-- BM-16 A question ahead of a live talk (F387). ⟦COPY-UNREVIEWED⟧ A moderator reads it first and does not see his name; the professional sees
     only the ones let through. Heavy words bring the help offer while he types, and he can still send them. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { enhance } from '$lib/enhance';
  import { FMT_DAY } from '$lib/sa-time';
  import { HELD, HELP_WORDS, LETTERS, MOST } from '$lib/question-says';
  import { onMount } from 'svelte';

  let { data, form } = $props();
  const kept = () => (form && 'words' in form ? String(form.words) : '');
  let words = $state(kept()), ref = $state(''), busy = $state(false);
  // one reference for one question: pressing again after a lost answer sends it once
  const fresh = () => { ref = crypto.randomUUID(); };
  onMount(fresh);
  const talk = $derived(data.talk), left = $derived(MOST - (talk?.mine.length ?? 0));
  const SAYS = { waiting: 'Waiting for a moderator to read it.', through: 'It is with the professional, without your name. There may not be time for every question.', unread: 'Nobody got to it before the talk. Sorry.' };
</script>

<svelte:head><title>Send a question ahead · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="BM-16" data-state={data.state}>
    <h1>Send a question ahead</h1>
    {#if data.state !== 'ok' || !talk}<PageState state={data.state === 'ok' ? 'error' : data.state} what="your questions" retry={() => location.reload()} />
    {:else}
      <p class="lede">{talk.title}</p>
      {#if form && 'done' in form}<p class="said" role="status">{form.done === 'sent' ? 'Sent. A moderator reads it first.' : 'Taken back. Nobody can see it now.'}</p>
      {:else if form && 'message' in form && form.message}<p class="said" role="alert">{form.message}</p>{/if}

      {#if talk.own}<p>This is your own talk. <a href="/expert/talks/{page.params.id}">See the questions men sent</a></p>
      {:else if !talk.open}<p>This talk takes no more questions.</p>
      {:else if left <= 0}<p>You have sent three questions, the most for one talk. Take one back to send another.</p>
      {:else}
        <form method="POST" action="?/send" use:enhance={() => { busy = true; return async ({ result, update }) => { await update({ reset: false }); busy = false; if (result.type === 'success') { words = ''; fresh(); } }; }}>
          <input type="hidden" name="ref" value={ref} />
          <label for="q-words">Your question</label>
          <textarea id="q-words" name="words" rows="4" maxlength={LETTERS} required bind:value={words} aria-describedby="q-who"></textarea>
          <p id="q-who">A moderator reads it first and doesn't see your name. Then the professional sees it, also without your name. Leave out names and places that could show who you are.</p>
          <HeavyOffer text={words} verb="send" />
          <button type="submit" class="lk-btn" disabled={!ref} aria-disabled={busy}>{busy ? 'Sending…' : 'Send my question'}</button>
        </form>
      {/if}

      {#if talk.mine.length}
        <h2>Your questions</h2>
        <ul>
          {#each talk.mine as q (q.id)}
            <li data-question={q.state}>
              <p class="words" id="w-{q.id}">{q.words}</p>
              {#if q.state === 'help'}
                <p>{HELP_WORDS}</p>
                <a class="lk-btn" href="/help" data-sveltekit-reload>See who you can talk to</a>
                <p>Your question was not passed on.</p>
              {:else if q.state === 'held'}<p>Not passed on. {q.why ? HELD[q.why] : ''}.</p>
              {:else}<p>{SAYS[q.state]}</p>{/if}
              <form method="POST" action="?/back" use:enhance><input type="hidden" name="id" value={q.id} /><button class="lk-btn ghost" aria-describedby="w-{q.id}">Take it back</button></form>
              <p class="small">Sent {FMT_DAY.format(new Date(q.at))}.</p>
            </li>
          {/each}
        </ul>
      {/if}
      <p class="small">Questions are deleted a week after the talk.</p>
    {/if}
    <a class="lk-btn ghost" href="/events/on/{page.params.id}">Back to the talk</a>
  </main>
</LookPage>

<style>
  main, form, li { display: flex; flex-direction: column; gap: 14px; }
  main { max-width: 640px; margin: 0 auto; padding: 28px 22px 48px; }
  h1, h2, p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 16px 0; border-top: 1px solid var(--t-muted); }
  .words { white-space: pre-wrap; font-weight: 600; color: var(--t-ink); }
  label { font-weight: 600; color: var(--t-ink); }
  textarea { box-sizing: border-box; width: 100%; padding: 12px 14px; border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-ink); font: inherit; font-size: calc(16px * var(--lk-a)); }
  main a:not(.lk-btn) { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-ink); font-weight: 700; }
  .said { font-weight: 600; color: var(--t-ink); }
  .small { font-size: calc(15px * var(--lk-a)); }
</style>
