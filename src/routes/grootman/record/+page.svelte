<!-- GM-31 What's recorded about me (F158): what is kept about his part as a grootman, who can see it, his own log. No man is named in it. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
</script>

<svelte:head><title>What's recorded about you · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="rec" data-screen-code="GM-31">
  <h1>What's recorded about you</h1>
  {#if !data.his}
    <p role="status">You don't walk with anyone, so nothing is recorded about you as a grootman.</p>
    <p><a href="/?screen=privacy">Your privacy</a></p>
  {:else}
    <section>
      <h2>What we keep</h2>
      <ul>
        <li>Which men you walk with, and since when.</li>
        <li>Your answers to their goals, the times to talk and the tasks between you.</li>
        <li>Your breaks, and if you stepped back.</li>
        <li>{data.read ? 'That you read the grootman rules, and when.' : 'That you read the grootman rules, once you have.'}</li>
        <li>The list below: what you did and when. It has no names and nothing a man wrote.</li>
      </ul>
      <p>You get no score, and you are not compared with other grootmen.</p>
    </section>
    <section>
      <h2>Who can see it</h2>
      <ul>
        <li>You.</li>
        <li>Each man sees what is between him and you.</li>
        <li>The admins who match men see who you walk with, and that you are on a break, paused or stepping back. Each time they open it, that is written down for you.</li>
        <li>If a man reports you, the moderators see his report.</li>
      </ul>
      <p><a href="/privacy/access">Who has seen your record</a></p>
    </section>
    {#if data.flexes}
      <section aria-labelledby="gr-f" data-flexes>
        <h2 id="gr-f">Your part in Flexes</h2>
        <p>Only you see this. The board shows the team, never you. The last {data.flexes.weeks} full weeks:</p>
        <ul>{#each data.flexes.actions as a (a.name)}<li>{a.name}: {a.weeks} of {data.flexes.weeks} weeks</li>{/each}</ul>
        <p><a href="/grootman/flexes">The grootmen's board</a></p>
      </section>
    {/if}
    <section aria-labelledby="gr-l">
      <h2 id="gr-l">What you did{data.paged ? ', earlier' : ''}</h2>
      {#if data.failed}<p role="status">Your list can't load right now. Try again in a moment.</p>
      {:else if !data.lines.length}<p>{data.paged ? 'Nothing earlier than this.' : 'Nothing yet.'}</p>
      {:else}
        <ul class="log">{#each data.lines as l, i (i)}<li><span>{l.did}</span><time datetime={l.at}>{WHEN.format(new Date(l.at))}</time></li>{/each}</ul>
        {#if data.older}<a class="lk-btn wide ghost" href="/grootman/record?before={data.older}">Earlier</a>{/if}
      {/if}
      {#if data.paged}<p><a href="/grootman/record">Back to the newest</a></p>{/if}
    </section>
    <p>Something wrong here? <a href="/settings/contact">Ask us to correct it</a></p>
    <p><a href="/?screen=privacy">Get a copy of everything, or delete it</a></p>
    <p><a href="/grootman/rules">Grootman rules</a></p>
    <p><a href="/grootman">Your men</a></p>
  {/if}
</main>
</LookPage>

<style>
  .rec { display: flex; flex-direction: column; gap: 18px; }
  section, h2 { margin: 0; }
  section { display: flex; flex-direction: column; gap: 10px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
  .log { list-style: none; padding: 0; }
  .log li { display: flex; flex-direction: column; gap: 2px; padding: 10px 0; border-bottom: 1px solid var(--t-line); }
  time { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
