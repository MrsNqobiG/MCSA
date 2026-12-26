<!-- BM-02 · Course page (lessons list) [P] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026.
     Title, author → advice label → lessons in order (length, "applicable" mark, finished tick) → read-aloud. F14: what he
     finished is kept on this phone only (courses-store.js). Not built: a download for offline (BM-06) and the grootman's
     weekly check-in (a §12.6 stop).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BETTER_MAN_CORE } from '$lib/better-man-core.js';
  import { loadDone, doneIn, nextUp, markNotDone, type Done } from '$lib/courses-store.js';

  let { data } = $props();
  const course = $derived(data.course);
  let speaking = $state(false);
  let done = $state<Done[] | null>([]); // null: this browser keeps nothing
  let said = $state('');
  const next = $derived(done?.length ? nextUp(done, course) : null);
  const finished = (lesson: string) => !!done?.some((d) => d.course === course.id && d.lesson === lesson);
  onMount(async () => { done = await loadDone().catch(() => null); });
  async function undo(lesson: { id: string; title: string }) {
    try { await markNotDone(course.id, lesson.id); done = await loadDone(); said = `${lesson.title}: not finished.`; }
    catch { said = "Couldn't change that on this phone. Nothing changed."; }
    document.getElementById(`open-${lesson.id}`)?.focus(); // the button he used is gone
  }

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
<main class="course lk-open" data-screen-code="BM-02">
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

  {#if done === null}<p class="meta">This browser won't let the app keep anything on the phone, so finished lessons can't be marked.</p>
  {:else if done.length && doneIn(done, course)}<p>You finished <strong>{doneIn(done, course)} of {course.lessons.length}</strong> lessons. Only this phone knows.</p>{/if}
  {#if next && done && doneIn(done, course)}<a class="lk-btn wide" href="/better-man/courses/{encodeURIComponent(course.id)}/lesson/{encodeURIComponent(next.id)}">Carry on: {next.title}</a>{/if}
  <p class="said" role="status">{said}</p>
  <ol class="lessons" aria-label="Lessons in this course">
    {#each course.lessons as lesson, i (lesson.id)}
      <li class="panel">
        <p class="meta">Lesson {i + 1} · {lesson.minutes} min{#if lesson.applicable}{' · '}You can turn it into a Plan{/if}</p>
        {#if finished(lesson.id)}<p class="tick">✓ Finished</p>{/if}
        <h2>{lesson.title}</h2>
        <div class="row">
          <a class="lk-btn sm" id="open-{lesson.id}" href="/better-man/courses/{encodeURIComponent(course.id)}/lesson/{encodeURIComponent(lesson.id)}" aria-label="Open lesson: {lesson.title}">Open lesson</a>
          {#if finished(lesson.id)}<button type="button" class="undo" aria-label="Mark as not finished: {lesson.title}" onclick={() => undo(lesson)}>Mark as not finished</button>{/if}
        </div>
      </li>
    {/each}
  </ol>

  <p class="links"><a href="/better-man/courses">All courses</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .tick, .said { margin: 0; font-weight: 700; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
  .undo { min-height: 48px; padding: 0; border: 0; background: none; color: var(--t-ink); font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .course { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .badge { margin: 0; align-self: flex-start; padding: 6px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 700; font-size: calc(13px * var(--lk-a)); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel a { align-self: flex-start; }
  .lessons { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(27px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
