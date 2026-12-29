<!-- GM-33 "Ask for a second look" (F434). ⟦COPY-UNREVIEWED⟧ What was written, one box for his words, and the answer when a person gave one.
     It never says who ended his role, who answered, or who reported him. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  const day = (at: string) => FMT_DAY.format(new Date(at));
  const gone = "This can't be read just now. Open the page again in a moment.";
  const send = () => { busy = true; return async ({ update }: { update: (o: { reset: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; }; };
</script>

<svelte:head><title>A second look · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-33" data-stage={data.look?.answer ? 'answered' : data.look ? 'waiting' : 'ask'}>
  <h1>A second look</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if data.look?.answer}
    <section aria-labelledby="sl-a">
      <h2 id="sl-a">The answer</h2>
      <p role="status"><b>{data.look.answer.outcome === 'changes' ? 'The decision changes.' : 'The decision stays.'}</b> Answered on {day(data.look.answer.on)}.</p>
      <p class="said">{data.look.answer.reason ?? gone}</p>
      {#if data.look.answer.outcome === 'changes'}
        <p>{data.still ? 'The role is yours again. A person is still looking at something that was reported, so it stays paused until that is done.' : 'You can walk with men again.'} You start with nobody, and nothing starts unless you say yes to a man.</p>
      {:else}
        <p>You no longer walk with men as their grootman. The rest of the app is yours as always. Still something to say? Write to the team.</p>
        <a class="lk-btn wide ghost" href="/settings/contact?about=grootman">Write to the team</a>
      {/if}
    </section>
  {:else if data.look}
    <p role="status"><b>You asked on {day(data.look.on)}.</b> A person who did not make the decision reads it. The answer comes to this page, and you are told. We can't say how long it takes.</p>
  {/if}
  {#if data.ended}
    <section aria-labelledby="sl-w">
      <h2 id="sl-w">What was written</h2>
      <p>Your grootman role ended on {day(data.ended.on)}. A person decided it, not a computer.</p>
      <p class="said">{data.ended.note ?? gone}</p>
    </section>
  {/if}
  {#if data.look}
    <section aria-labelledby="sl-y"><h2 id="sl-y">What you wrote</h2><p class="said">{data.look.said ?? gone}</p></section>
  {:else}
    <form method="POST" use:enhance={send}>
      <h2>Ask for a second look</h2>
      <p>A person who did not make this decision reads it and answers. You can ask once, so take your time.</p>
      <label for="sl-t">What should they know? Leave out names, and what your men told you.</label>
      <textarea id="sl-t" name="words" rows="6" required maxlength={data.most} value={form?.kept ?? ''}></textarea>
      <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Ask for a second look'}</button>
    </form>
  {/if}
  <p>This can sit heavy. You don't have to carry it alone.</p>
  <p><a href="/grootman">Back to your grootman page</a></p>
</main>
</LookPage>

<style>
  .page, form, section { display: flex; flex-direction: column; gap: 14px; }
  h2, p { margin: 0; }
  p, label { font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .said { white-space: pre-wrap; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .err { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: calc(16px * var(--lk-a)); padding: 10px; color: inherit; background: var(--t-surface); border: 1px solid var(--t-line); border-radius: 3px; }
</style>
