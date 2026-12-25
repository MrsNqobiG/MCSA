<!-- BM-04 · Course finished [P] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026. A calm "Course done."
     → what next. Removed on review: the "+5 Man Power" line (Man Power is not connected; said plainly instead) and the
     link to a milestone card that does not exist (N101 is not built). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_CORE, courseById } from '$lib/better-man-core.js';

  const course = $derived(courseById(page.params.id));
  const others = $derived(BETTER_MAN_CORE.courses.filter((c) => c.id !== course?.id));
</script>

<svelte:head><title>Course done · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="course-done" data-screen-code="BM-04">
  <p class="lk-label" role="note">Demo · nothing is recorded</p>
  <h1>Course done.</h1>
  {#if course}
    <p class="lede">{course.title}</p>
    <p class="meta">{BETTER_MAN_CORE.manPowerNote}</p>
  {/if}

  <section class="panel" aria-labelledby="next-h">
    <h2 id="next-h">What next?</h2>
    {#each others as c (c.id)}
      <a class="lk-btn ghost wide" href="/better-man/courses/{encodeURIComponent(c.id)}">{c.title}</a>
    {/each}
    {#if course}
      <a class="lk-btn ghost wide" href="/better-man/plans/from-lesson?course={encodeURIComponent(course.id)}">Turn this course into a Plan</a>
    {/if}
    <a class="lk-btn ghost wide" href="/better-man">Back to Better Man</a>
  </section>
</main>
</LookPage>

<style>
  .course-done { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
