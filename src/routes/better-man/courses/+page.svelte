<!-- L1 · Courses (Better Man) [B] (Screens List §3 L1). Reviewed and rebuilt from Gemini batch 14, 19 Dec 2026: the filters,
     the duplicate catalogue and the "offline download" claims were removed (nothing downloads yet). The courses are DEMO
     copy (config/better-man-core.v0.json): no verified expert has written or reviewed them.
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import { BETTER_MAN_CORE, courseById, lessonOf } from '$lib/better-man-core.js';
  import { loadDone, doneIn, dueAgain, type Done } from '$lib/courses-store.js';

  let done = $state<Done[]>([]);
  let due = $state<{ href: string; title: string }[]>([]);
  onMount(async () => {
    done = await loadDone().catch(() => []); // no private storage: the courses still open, with no count
    due = dueAgain(done, Date.now()).flatMap((d) => {
      const c = courseById(d.course), l = c && lessonOf(c, d.lesson);
      return l ? [{ href: `/better-man/courses/${d.course}/lesson/${d.lesson}`, title: l.title }] : [];
    });
  });
</script>

<svelte:head><title>Courses · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="courses lk-open" data-screen-code="L1">
  <p class="lk-label demo-chip" role="note">Demo data</p>
  <h1>Courses</h1>
  <p class="lede">Short lessons, a few minutes each. No tests, no scores. Basic lessons are always free.</p>
  <p class="meta">{BETTER_MAN_CORE.demoNote}</p>

  {#if due.length}
    <section class="panel" aria-labelledby="again-h">
      <h2 id="again-h">You wanted to see these again</h2>
      {#each due as d (d.href)}<a class="lk-btn ghost wide" href={d.href}>{d.title}</a>{/each}
    </section>
  {/if}

  <ul class="list" aria-label="Courses">
    {#each BETTER_MAN_CORE.courses as c (c.id)}
      {@const n = doneIn(done, c)}
      <li class="panel">
        <p class="meta">{c.theme} · {c.lessons.length} lessons · Free</p>
        <h2>{c.title}</h2>
        {#if n}<p class="meta">{n === c.lessons.length ? 'You finished this course.' : `You finished ${n} of ${c.lessons.length} lessons.`}</p>{/if}
        {#if c.partnerLabel}<p class="meta">{c.partnerLabel}</p>{/if}
        <a class="lk-btn sm" href="/better-man/courses/{encodeURIComponent(c.id)}">{n === 0 ? 'Open course' : n === c.lessons.length ? 'Open again' : 'Carry on'}<span class="sr">{': '}{c.title}</span></a>
      </li>
    {/each}
  </ul>

  <p class="meta">Finishing one unlocks nothing.</p>
  <div class="acts">
    <a class="lk-btn ghost wide" href="/better-man/lessons">Lessons by professionals and partners</a>
    <a class="lk-btn ghost wide" href="/events?type=talk">Live talks</a>
    <a class="lk-btn ghost wide" href="/better-man/courses/extra">Optional extras</a>
    <a class="lk-btn ghost wide" href="/better-man/courses/awards">Course awards</a>
    <a class="lk-btn ghost wide" href="/better-man/brothers-fund">Ask the brother's fund</a>
    <a class="lk-btn ghost wide" href="/better-man">Back to Better Man</a>
  </div>
</main>
</LookPage>

<style>
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .courses { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  h2 { margin: 0; font: 500 calc(27px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel a { align-self: flex-start; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
