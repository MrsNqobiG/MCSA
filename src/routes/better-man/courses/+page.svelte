<!-- L1 · Courses (Better Man) [B] (Screens List §3 L1). Reviewed and rebuilt from Gemini batch 14, 19 Dec 2026: the filters,
     the duplicate catalogue and the "offline download" claims were removed (nothing downloads yet). The courses are DEMO
     copy (config/better-man-core.v0.json): no verified expert has written or reviewed them. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_CORE } from '$lib/better-man-core.js';
</script>

<svelte:head><title>Courses · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="courses" data-screen-code="L1">
  <p class="lk-label demo-chip" role="note">Demo data</p>
  <h1>Courses</h1>
  <p class="lede">Short lessons, a few minutes each. No tests, no scores. Basic lessons are always free.</p>
  <p class="meta">{BETTER_MAN_CORE.demoNote}</p>

  <ul class="list" aria-label="Courses">
    {#each BETTER_MAN_CORE.courses as c (c.id)}
      <li class="panel">
        <p class="meta">{c.theme} · {c.lessons.length} lessons · Free</p>
        <h2>{c.title}</h2>
        {#if c.partnerLabel}<p class="meta">{c.partnerLabel}</p>{/if}
        <a class="lk-btn sm" href="/better-man/courses/{encodeURIComponent(c.id)}">Open course</a>
      </li>
    {/each}
  </ul>

  <p class="meta">Finishing one unlocks nothing.</p>
  <div class="acts">
    <a class="lk-btn ghost wide" href="/better-man/courses/extra">Optional extras</a>
    <a class="lk-btn ghost wide" href="/better-man/courses/awards">Course awards</a>
    <a class="lk-btn ghost wide" href="/better-man/brothers-fund">Ask the brother's fund</a>
    <a class="lk-btn ghost wide" href="/better-man">Back to Better Man</a>
  </div>
</main>
</LookPage>

<style>
  .courses { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); }
  .panel a { align-self: flex-start; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
