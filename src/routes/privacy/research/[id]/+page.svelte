<!-- ST-11 Join a study, ST-12 one interview or group talk, ST-13 Leave (F270). Plain words: it is about his data. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ ⟦NEEDS-SOURCE: an ethics committee's own consent wording⟧ -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import type { SubmitFunction } from '$app/forms';
  import { page } from '$app/state';
  import { noAnswer } from '$lib/jobs';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { FMT_DATE_TIME, FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  let old = $state(false), waiting = $state<Waiting>();
  /** F500: leaving, or his no, waits on his phone when nothing answers. A yes never does: he says yes to the words as they stand when MCSA has them. */
  const out = (what: string): SubmitFunction => async ({ formData, action, submitter }) => {
    const job = `study:${page.params.id}:${formData.get('session') ?? ''}`; await waiting?.fresh(job); // his yes now, too, ends a no that waits
    if (submitter?.getAttribute('value') === 'yes') return;
    old = true;
    return async ({ result, update }) => {
      if (noAnswer(result) && await waiting?.keep(what, job, action, formData)) return;
      old = false; await update();
    };
  };
  const s = $derived(data.s), code = $derived(s?.said === 'yes' ? 'ST-13' : s?.tier === 'C' ? 'ST-12' : 'ST-11');
  const WHO = 'Nobody at MCSA can see that you joined. Staff see only how many men did, and no number under 10. The study would know you by a random number, never by your name here.', LEAVE = 'You can leave on this page at any time. No reason is asked. Your answers are then deleted, and so is the link between you and the study. Group totals that are published already can’t be changed.', NOTHING = 'MCSA collects nothing for this study yet. If that starts, you read it here first.', ASKS = 'MCSA asks these on Home, once a day each, for 7 days from the day after you join. Never in your quiet hours. You can skip any of them. Your answers are kept under a random number, apart from your account.';
  const kept = $derived(!!s?.questions.length), say = $derived(kept ? ASKS : NOTHING);
const lines = $derived(s ? [s.title, s.about, 'What would be collected.', s.collects, 'Who sees it.', WHO, 'How to leave.', LEAVE, say, ...s.questions.map((q) => `${q.ask} ${q.choices.join(', ')}.`)] : []);
</script>

<svelte:head><title>{s?.title ?? 'A study'} · Privacy</title></svelte:head>

{#snippet leave(session: string, what: string)}
  <details><summary>Leave {what}</summary>
    <p>Your answers are deleted now, and nothing of yours is used for it again. What is published already as a group total stays. We don’t ask you again.</p>
    <form method="POST" action="?/leave" use:enhance={out(`that you leave ${what}`)}><input type="hidden" name="session" value={session} /><button class="lk-btn wide" aria-label="Yes, leave {what}">Yes, leave</button></form></details>
{/snippet}
{#snippet answer(session: string, yes: string, what: string)}
  <form method="POST" action="?/answer" use:enhance={out(`your no to this study`)} class="two"><input type="hidden" name="session" value={session} /><input type="hidden" name="version" value={s?.version} />
    <button class="lk-btn wide" name="say" value="yes" aria-label="{yes}{what}">{yes}</button><button class="lk-btn wide" name="say" value="no" aria-label="No thanks{what}">No thanks</button></form>
{/snippet}

<HelpLink />
<LookPage>
  <main class="res" data-screen-code={code}>
    {#if !s}<h1>A study</h1><p role="alert">This study could not be loaded. Check your signal and open this page again.</p>
    {:else}
      <h1>{s.title}</h1>
      {#if form?.message && !old}<p class="said" role="alert">{form.message}</p>{/if}
      <Waiting bind:this={waiting} href={page.url.pathname} />
      {#if s.closed}<p class="said">This study is closed.</p>{/if}
      <ReadAloud {lines} label="Listen (uses your phone's voice, no data)" />
      <p class="body">{s.about}</p>
      <section aria-labelledby="w-h"><h2 id="w-h">What would be collected</h2><p class="body">{s.collects}</p><p><b>{say}</b></p>
        {#if kept}<ul data-questions>{#each s.questions as q (q.ask)}<li><b>{q.ask}</b><span>{q.choices.join(' · ')}</span></li>{/each}</ul>{/if}</section>
      <section aria-labelledby="v-h"><h2 id="v-h">Who sees it</h2><p>{WHO}</p></section>
      <section aria-labelledby="l-h"><h2 id="l-h">How to leave</h2><p>{LEAVE}</p></section>
      <section aria-labelledby="e-h"><h2 id="e-h">Who approved it</h2><p>{s.ethicsBy}. Reference: {s.ethicsRef}.</p></section>
      <p>Joining earns you nothing here, and saying no costs you nothing.</p>
      {#if s.tier === 'B'}
        {#if s.said === 'yes'}<section aria-labelledby="r-h"><h2 id="r-h">Your receipt</h2><p>You joined on {FMT_DAY.format(new Date(s.at as string))}, to the words on this page.</p>
          {#if data.mine?.length}<details><summary>Your answers so far</summary><ul data-mine>{#each data.mine as a, i (i)}<li><span>Day {a.day}. {a.ask}</span><b>{a.answer}</b></li>{/each}</ul></details>{:else if data.mine === null}<p>Your answers could not be loaded now. They are not lost.</p>{:else if kept}<p>You have not answered anything yet.</p>{/if}
          {@render leave('', 'this study')}</section>
        {:else if !s.closed}{#if s.said === 'no'}<p>You said no to this one. You can still join.</p>{/if}{@render answer('', 'Yes, I’ll join', '')}{/if}
      {:else}
        <section aria-labelledby="t-h"><h2 id="t-h">Sessions</h2><p>You say yes to one session at a time. What is said would be written down without names and kept in South Africa.</p>
          {#if s.sessions.length}<ul>{#each s.sessions as x (x.id)}{@const when = FMT_DATE_TIME.format(new Date(x.at))}<li data-session={x.said ?? 'open'}><h3>{when}</h3><p>{x.format}. Recorded: {x.recorded}.</p>
            {#if x.said === 'yes'}<p><b>You said yes to this session.</b></p>{@render leave(x.id, `the session of ${when}`)}
            {:else if !s.closed}{#if x.said === 'no'}<p>You said no to this session. You can still say yes.</p>{/if}{@render answer(x.id, 'Yes, for this session', `: ${when}`)}{/if}</li>{/each}</ul>
          {:else}<p>No session is planned now.</p>{/if}</section>
      {/if}
    {/if}
    <a class="back" href="/privacy/research">Research: your say</a>
  </main>
</LookPage>

<style>
  .res, section, form, details { display: flex; flex-direction: column; gap: var(--rel-md); } section, form { gap: 10px; } details { display: block; }
  h1, h2, h3, p { margin: 0; overflow-wrap: anywhere; } h2 { font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); } h3 { font-size: calc(16px * var(--lk-a)); }
  .body { white-space: pre-line; } .said { font-weight: 700; }
  ul { list-style: none; margin: 0; padding: 0; } li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-top: 1px solid var(--t-line); }
  summary, .back { min-height: 48px; display: flex; align-items: center; color: var(--t-text); text-decoration: underline; cursor: pointer; } .back { align-self: flex-start; } details p { margin-bottom: 10px; }
</style>
