<!-- BM-02 · Course page (lessons list) [P] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026.
     Title, author → advice label → lessons in order (length, "applicable" mark) → read-aloud. Removed on review: the
     download button (it saved nothing), the "reviewed by a second verified expert" line (untrue for demo copy), the
     progress ticks (nothing records them yet) and the grootman weekly check-in switch (it did nothing; grootman features
     are a §12.6 stop). Each is said plainly on the page instead. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BETTER_MAN_CORE } from '$lib/better-man-core.js';

  let { data } = $props();
  const course = $derived(data.course);
  let speaking = $state(false);

  function readOverview() {
    const res = speakLines([course.title, ...course.lessons.map((l, i) => `Lesson ${i + 1}: ${l.title}`), course.adviceNote], loadAccess(), { lang: 'en', userContent: false });
    speaking = res.ok;
  }
  function stopRead() {
    stopSpeaking();
    speaking = false;
  }
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>{course.title} · Courses</title></svelte:head>

<HelpLink />
<LookPage>
<main class="course" data-screen-code="BM-02">
  <p class="lk-label demo-chip" role="note">Demo data</p>
  <h1>{course.title}</h1>
  <p class="meta">By {course.author}. {BETTER_MAN_CORE.demoNote}</p>
  {#if course.partnerLabel}<p class="badge" role="note">{course.partnerLabel}</p>{/if}
  <p class="notice" role="note">{course.adviceNote}</p>

  <div class="acts">
    {#if speaking}
      <button type="button" class="lk-btn ghost wide" onclick={stopRead}>Stop reading</button>
    {:else}
      <button type="button" class="lk-btn ghost wide" onclick={readOverview}>Read the course outline aloud</button>
    {/if}
  </div>

  <ol class="lessons" aria-label="Lessons in this course">
    {#each course.lessons as lesson, i (lesson.id)}
      <li class="panel">
        <p class="meta">Lesson {i + 1} · {lesson.minutes} min{#if lesson.applicable} · You can turn it into a Plan{/if}</p>
        <h2>{lesson.title}</h2>
        <a class="lk-btn sm" href="/better-man/courses/{encodeURIComponent(course.id)}/lesson/{encodeURIComponent(lesson.id)}">Open lesson</a>
      </li>
    {/each}
  </ol>

  <p class="meta">Not built yet: saving which lessons you finished, downloading a course for offline, and asking your grootman to check in weekly.</p>
  <p class="links"><a href="/better-man/courses">All courses</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .course { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .badge { margin: 0; align-self: flex-start; padding: 6px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 700; font-size: calc(13px * var(--lk-a)); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel a { align-self: flex-start; }
  .lessons { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
