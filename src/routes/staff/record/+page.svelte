<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
  const when = (at: string) => WHEN.format(new Date(at));
</script>

<!-- PR-42, MD-22 My record (F164). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>My record</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-42">
  <h1>My record</h1>
  <p>What MCSA wrote down about your own work. Only your own: a colleague can't open this page for you, and you can't open theirs. It names no man and holds nothing a man wrote. You get no score.</p>
  {#if data.down}
    <p class="box" role="alert">Your record could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.holds.length}
      <h2>When your reading was stopped</h2>
      <p>This happens by itself when many private things are opened in a short time. It is a check, not a judgement: an admin looks and lets it start again.</p>
      <ul>{#each data.holds as h (h.from)}<li><p>From {when(h.from)}{h.until ? ` to ${when(h.until)}` : '. Still stopped'}.</p>{#if h.note}<p>What the admin wrote: {h.note}</p>{/if}</li>{/each}</ul>
    {/if}
    {#if data.notices.length}
      <h2>What you were told</h2>
      <ul class="plain" data-notices>{#each data.notices as n (n.href)}<li><a class="back" href={n.href}>{n.name}</a><span>{!n.read ? "You haven't read it yet." : n.read.current ? `You read it on ${when(n.read.at)}.` : `You read it on ${when(n.read.at)}. The words have changed since then.`}</span></li>{/each}</ul>
    {/if}
    <h2>What you did{data.paged ? ', earlier' : ''}</h2>
    {#if data.lines.length}
      <ul class="plain">{#each data.lines as l, i (i)}<li><b>{l.did}</b><time datetime={l.at}>{when(l.at)}</time>{#if l.reason}<span>Your reason: {l.reason}</span>{/if}</li>{/each}</ul>
    {:else}<p>{data.paged ? 'Nothing earlier than this.' : 'Nothing yet.'}</p>{/if}
    {#if data.older}<a class="back" href="/staff/record?before={data.older}">Earlier</a>{/if}
    {#if data.paged}<a class="back" href="/staff/record">Back to the newest</a>{/if}
    {#if data.flexes}
      <h2>Your part in Flexes</h2>
      <p>Only you see this. The board shows the team, never you. The last {data.flexes.weeks} full weeks:</p>
      <ul class="plain" data-flexes>{#each data.flexes.actions as a (a.name)}<li>{a.name}: {a.weeks} of {data.flexes.weeks} weeks</li>{/each}</ul>
      <a class="back" href="/staff/flexes">Your team's board</a>
    {/if}
    <a class="back" href="/staff/choices">Your choices</a>
    <a class="back" href="/staff/comfort">Make it work for you</a>
    <a class="back" href="/staff/notice">All that is written down about you, and who sees it</a>
    <h2>What the system watches</h2>
    <a class="back" href="/staff/watch">Each check, when it goes off, and what happens then</a>
    <h2>Something wrong?</h2>
    <p>These lines can't be changed, not by you and not by us. If one is wrong, write to the team, and a person answers.</p>
    <a class="back" href="/settings/contact">Ask for a correction</a>
  {/if}
  <a class="back" href={data.desk}>Back to your desk</a>
</main>

<style>
  .plain li { display: flex; flex-direction: column; gap: 2px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
  time { font-size: 14px; color: var(--muted); }
</style>
