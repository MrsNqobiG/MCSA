<!-- Batch 07 · N86 Crews home [D].
     Built with LookPage and the kit (Icon).
     Shows his active crew and next huddle time (or join prompt when ?crew=0), Join/Start links,
     and one plain line per brotherhood circle (Firesides / Crew / Net / Grootman [P]). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { CREWS_COMMUNITY, DEMO_CREWS } from '$lib/crews-community.js';

  const hasCrew = $derived(page.url.searchParams.get('crew') !== '0');
  const myCrew = DEMO_CREWS[0];
  const arrowProps = { name: 'arrow-right', size: 18 };
</script>

<svelte:head><title>Crews · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crews-home" data-screen-code="N86">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>My crew</h1>
    <p class="lede">5 to 8 brothers on one theme with a weekly huddle. Growth and peer support — never therapy.</p>

    {#if hasCrew}
      <section class="panel highlight" aria-labelledby="n86-my-h">
        <p class="lk-label">Your active crew</p>
        <h2 id="n86-my-h">{myCrew.name}</h2>
        <p class="meta">{myCrew.themeLabel} · {myCrew.language} · Next huddle: {myCrew.time}</p>
        <a class="lk-btn wide" href="/crews/{myCrew.id}">
          <span>Open crew page</span> <Icon {...arrowProps}/>
        </a>
      </section>
    {:else}
      <section class="panel highlight" role="status">
        <p class="body"><strong>You are not in a crew yet.</strong> Match with 5 to 8 brothers on your theme, browse open crews, or start one.</p>
      </section>
    {/if}

    <nav class="acts" aria-label="Crew actions">
      <a class="lk-btn wide" href="/crews/join">Join a crew</a>
      <a class="lk-btn ghost wide" href="/crews/browse">Browse open crews or use a code</a>
      <a class="lk-btn ghost wide" href="/crews/start">Start a crew</a>
    </nav>

    <section class="panel" aria-labelledby="n86-circles-h">
      <h2 id="n86-circles-h">How the four circles fit together</h2>
      <dl class="circles">
        {#each CREWS_COMMUNITY.crews.circles as c (c.name)}
          <div class="circle">
            <dt>{c.name}</dt>
            <dd>{c.line}</dd>
          </div>
        {/each}
      </dl>
    </section>

    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .crews-home { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel a { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .circles { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .circle dt { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .circle dd { margin: 2px 0 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
