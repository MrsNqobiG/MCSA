<!-- BM-35 · Tools home [D] (Screens List §3; Coping Toolkit spec §1, §3; Δ041, Δ053, Δ180). Reviewed and rebuilt from Gemini
     batch 13, 19 Dec 2026. Tools grouped by need in plain words (no diagnosis), each with its evidence level → "Talk it through
     with a pro" (BM-40) → "Is this normal?" cards (BM-39). Box breathing and cyclic sighing open the existing calm shell
     (/tools/box, /tools/sigh); the others open a step card. Tools earn no Man Power. Evidence levels are the spec's.
     F16: "My patterns" (BM-41) is back, on an encrypted log. Removed on review: a medical line about
     stopping drinking (unsigned medical advice; help is the HelpLink and the help card).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_TOOLS, toolsByNeed, toolHref } from '$lib/better-man-tools.js';

  const groups = toolsByNeed(), drink = BETTER_MAN_TOOLS.drinkCard;
</script>

<svelte:head><title>Tools · Better Man</title></svelte:head>

<HelpLink />
<LookPage>
<main class="bm-tools lk-open" data-screen-code="BM-35">
  <h1>Tools</h1>
  <p class="lede">Short skills to steady yourself, grouped by what you need. Each one shows how strong its evidence is. {BETTER_MAN_TOOLS.notHelpLine}</p>
  <p class="meta">No clinician has signed off the steps or the evidence yet.</p>

  {#each groups as g (g.need)}
    <section aria-labelledby="need-{g.tools[0].id}">
      <h2 id="need-{g.tools[0].id}">{g.need}</h2>
      <ul class="list">
        {#each g.tools as t (t.id)}
          <li class="panel">
            <p class="name">{t.name}</p>
            <p class="level">Evidence: {t.evidenceLevel}</p>
            <p class="meta">{t.how}</p>
            <div class="row">
              <a class="lk-btn sm" href={toolHref(t)}>Start {t.name}</a>
              <a class="lk-btn sm ghost" href="/better-man/tools/{encodeURIComponent(t.id)}/evidence">Evidence and source<span class="vh"> for {t.name}</span></a>
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  <section class="panel" aria-labelledby="drink-h">
    <h2 id="drink-h">{drink.title}</h2>
    <p>{drink.body}</p>
    <p class="meta">No clinician has checked these words yet.</p>
    <div class="row">
      <a class="lk-btn sm" href="/better-man/pros">See a professional</a>
      <a class="lk-btn sm ghost" href="/directory">Services near you</a>
    </div>
  </section>

  <section class="panel" aria-labelledby="person-h">
    <h2 id="person-h">Want a person alongside the tools?</h2>
    <div class="row">
      <a class="lk-btn sm" href="/better-man/pros">Talk it through with a pro</a>
      <a class="lk-btn sm ghost" href="/better-man/tools/is-this-normal">"Is this normal?"</a>
    </div>
  </section>
  <p class="links"><a href="/better-man/tools/patterns">My patterns</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .bm-tools { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede { margin: 0; }
  h2 { margin: 0 0 12px; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 8px; }
  .name { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.12 var(--lk-display); font-variant-numeric: lining-nums; color: var(--t-ink); }
  .level { margin: 0; font-weight: 700; font-size: calc(13px * var(--lk-a)); color: var(--t-accent); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .row { display: flex; flex-direction: column; gap: 8px; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .links { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
