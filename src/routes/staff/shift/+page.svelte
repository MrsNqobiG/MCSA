<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const when = (at: string) => WHEN.format(new Date(at));
  const w = $derived(data.waiting), s = $derived(data.shift);
  // the distress queue first; each opens its own page, where the reason is asked
  const rows = $derived(w ? [[w.distress, 'to read in the review queue', '/review'], [w.reports, w.reports === 1 ? 'report' : 'reports', '/moderate'], [w.looks, w.looks === 1 ? 'man asks for a second look' : 'men ask for a second look', '/moderate'], [w.rallies, w.rallies === 1 ? 'rally request' : 'rally requests', '/moderate'], [w.words, 'held for a look, on rallies', '/moderate'], [w.late, 'of those came in while no moderator was on', '/moderate/unchecked'], [w.files, w.files === 1 ? "professional's file to check" : "professionals' files to check", '/verify']] as [number, string, string][] : []);
  const some = $derived(rows.filter((r) => r[0]));
</script>

<!-- MD-03 Shift hub and MD-18 Shift handover (F168, L974). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your shift</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-03" data-on={s?.since ? 'yes' : 'no'}>
  <h1>Your shift</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.ended && !s?.since}<p class="box" role="status">Your shift has ended. Thank you. Now go and rest.</p>{/if}
  {#if data.weeks}<p class="box" data-thanks>Last week you were here for {data.weeks === 1 ? 'one shift' : `${data.weeks} shifts`}. Thank you for your time. Men could be honest because somebody was watching over the rooms.</p>{/if}
  {#if !s}
    <p class="box" role="alert">Your shift could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if s.since}<p>You are on since {when(s.since)}.</p>
    {:else}<p>You are not on shift.</p><form method="POST" action="?/start"><button>Start shift</button></form>{/if}
  {/if}

  {#if data.care?.recent}
    <h2>How it is for you</h2>
    {#if data.care.restUntil}<p class="box" role="status">You are on a break until {when(data.care.restUntil)}. The queue holds.</p>
    {:else if data.care.offered}<p class="box" role="status"><b>You have read a lot of hard posts. Please take ten.</b> The queue holds.</p>{/if}
    <p>Posts you read in the review queue this shift: {data.care.read}. Only you see this.</p>
    {#if data.care.support}<p>That can stay with a man. You don't have to carry it alone.</p>{/if}
    <a class="back" href="/staff/shift/care">A break, how you are, and support</a>
  {/if}

  <h2>What is waiting</h2>
  {#if !w}<p class="box" role="alert">The counts could not be loaded. The queues themselves may still open: <a href="/review">review queue</a>, <a href="/moderate">reports</a>.</p>
  {:else if some.length}<ul class="rows">{#each some as [n, what, href] (what)}<li><a {href}><b>{n}</b> {what}</a></li>{/each}</ul>
  {:else}<p>Nothing waiting. Quiet rooms get a visit, not a warning.</p>{/if}

  {#if s}
    <h2>Who is on</h2>
    <p>{s.others.length ? `With you: ${s.others.join(', ')}.` : 'No other moderator is on shift.'}</p>
    <p>{s.proOnCall ? 'A professional is on call.' : 'No professional is on call right now. The help page and its numbers work as always.'}</p>

    {#if s.onAuthors}<p>{s.onAuthors === 1 ? 'One rally waits' : `${s.onAuthors} rallies wait`} for the author's own yes or no. There is nothing for you to do on {s.onAuthors === 1 ? 'it' : 'them'} yet.</p>{/if}

    <h2>From earlier shifts</h2>
    {#each s.notes as n (n.at)}<div class="note"><p class="words">{n.text}</p><p class="by">{n.by}, <time datetime={n.at}>{when(n.at)}</time></p></div>
    {:else}<p>No notes yet.</p>{/each}

    {#if s.since || (form && 'note' in form)}
      <h2>End your shift</h2>
      <form method="POST" action="?/end" class="fields" data-later>
        <label>A note for the next moderator (if there is something to say)<textarea name="note" rows="4" maxlength={data.most}>{form && 'note' in form ? form.note : ''}</textarea></label>
        <p>What needs an eye, and where. Never a man's name or what he wrote.</p>
        {#if s.holding}<p>You have {s.holding === 1 ? 'one report or post' : `${s.holding} reports or posts`} open. {s.holding === 1 ? 'It goes' : 'They go'} back to the others when you end your shift.</p>{/if}
        <button>End shift</button>
      </form>
    {/if}
  {/if}
  <a class="back" href="/staff/shift/alerts">Alerts on my phone</a>
  <a class="back" href="/staff/training">Your training</a>
  <a class="back" href="/staff/guide">Rules and guidance</a>
  <a class="back" href="/staff/look-again">Would you decide the same?</a>
  <a class="back" href="/staff/practice">Practise on made-up reports</a>
  <a class="back" href="/staff/notice">{data.notice === 'read' ? 'What is written down about you' : data.notice === 'changed' ? 'What is written down about you has changed. Read it' : 'Read what is written down about you'}</a>
  <a class="back" href="/staff/record">My record</a>
  <a class="back" href="/staff/goodbye">Step back from the team</a>
  <a class="back" href="/moderate">Reports</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li, .note { border-bottom: 1px solid var(--line); }
  .rows a { display: flex; gap: 8px; align-items: center; min-height: 48px; color: var(--ink); }
  .note { padding-bottom: 10px; }
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .by { font-size: 14px; color: var(--muted); }
  textarea { padding: 10px 12px; }
</style>
