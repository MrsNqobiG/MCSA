<!-- L2 · Lesson player (read-aloud) [B] (Screens List §3 L2). Reviewed and rebuilt from Gemini batch 14 (which mislabelled it
     BM-43), 19 Dec 2026. The lesson text on screen, read aloud by the phone's own voice (no data used), then "Done" → BM-03.
     Removed on review: the "optional video" button (no video exists) and the invented lesson script (the text now comes
     from the course config, marked DEMO).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { BETTER_MAN_CORE } from '$lib/better-man-core.js';

  let { data } = $props();
  const course = $derived(data.course);
  const lesson = $derived(data.lesson);
  import { goto } from '$app/navigation';
  import { markDone } from '$lib/courses-store.js';
  /** F14: his tap ticks it, on this phone. The next page says so if the phone would not keep it. */
  async function finish(e: MouseEvent) {
    e.preventDefault();
    const href = (e.currentTarget as HTMLAnchorElement).href;
    await markDone(course.id, lesson.id, Date.now()).catch(() => {});
    await goto(href);
  }
</script>

<svelte:head><title>{lesson.title} · {course.title}</title></svelte:head>

<HelpLink />
<LookPage>
<main class="lesson lk-open" data-screen-code="L2">
  <p class="lk-label demo-chip" role="note">Demo lesson · {lesson.minutes} min</p>
  <h1>{lesson.title}</h1>
  <p class="meta">{course.title}. {BETTER_MAN_CORE.demoNote}</p>

  {#key lesson.id}<ReadAloud lines={[lesson.title, ...lesson.body]} label="Listen (your phone's own voice)"/>{/key}

  <article class="panel" aria-label="The lesson">
    {#each lesson.body as p, i (i)}
      <p class="body">{p}</p>
    {/each}
  </article>

  <div class="acts">
    <a class="lk-btn wide" href="/better-man/courses/{encodeURIComponent(course.id)}/complete?lesson={encodeURIComponent(lesson.id)}" onclick={finish}>Done with this lesson</a>
    <a class="lk-btn ghost wide" href="/better-man/courses/{encodeURIComponent(course.id)}">Back to {course.title}</a>
  </div>
</main>
</LookPage>

<style>
  .lesson { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .body { margin: 0; font-size: calc(18px * var(--lk-a)); line-height: 1.55; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
