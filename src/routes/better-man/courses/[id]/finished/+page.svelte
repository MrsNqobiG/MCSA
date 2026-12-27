<!-- BM-04 · Course finished [P] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026. A calm "Course done."
     → what next. Removed on review: the "+5 Man Power" line (Man Power is not connected; said plainly instead) and the
     link to a milestone card that does not exist (N101 is not built).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_CORE, courseById } from '$lib/better-man-core.js';

  const course = $derived(courseById(page.params.id));
  import { loadDone, nextUp, type Done } from '$lib/courses-store.js';
  let done = $state<Done[] | null | undefined>(undefined); // null: this browser keeps nothing
  const left = $derived(course && done ? nextUp(done, course) : null); // opened early: say what is left, never "done"
  onMount(async () => { done = await loadDone().catch(() => null); });
  const others = $derived(BETTER_MAN_CORE.courses.filter((c) => c.id !== course?.id));
</script>

<svelte:head><title>End of the course · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="course-done lk-open" data-screen-code="BM-04" data-state={done === undefined ? 'loading' : done === null ? 'unavailable' : 'ready'}>
  <h1>{!course ? 'Course not found' : done === undefined ? course.title : done === null ? 'That was the last lesson' : left ? 'Not finished yet' : 'Course done.'}</h1>
  {#if course}
    {#if done !== undefined}<p class="lede">{course.title}</p>{/if}
    {#if done === null}<p><StillClearing stores={['mcsa-courses']}>This browser won't let the app keep anything on the phone, so finished lessons can't be marked.</StillClearing></p>{/if}
    {#if left}<a class="lk-btn wide" href="/better-man/courses/{encodeURIComponent(course.id)}/lesson/{encodeURIComponent(left.id)}">Next lesson: {left.title}</a>{/if}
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
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
