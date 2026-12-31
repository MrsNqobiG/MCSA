<!-- BM-32 · Confirm a finished task (Screens List §3; Δ014, Δ061, Δ123). F256 made it real: what his men told him is done. "Not yet"
     keeps nothing and tells nobody, so it is a link away, not a button that seems to save. He is never told about Man Power here:
     whether a man has it on is the man's own. Staff confirming after a wait: the wait is ⟦OPEN-OPERATOR⟧. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { SubmitFunction } from './$types';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  let { data, form } = $props();
  let busy = $state(false), lost = $state(false), said = $state(''), head = $state<HTMLElement>();
  const send = (handle: string): SubmitFunction => () => {
    busy = true; lost = false; said = '';
    return async ({ result, update }) => {
      if (result.type === 'error') lost = true;
      else { await update({ reset: false }); if (result.type === 'success') { said = `Confirmed. ${handle} can see it.`; await tick(); head?.focus(); } }
      busy = false;
    };
  };
</script>

<svelte:head><title>Confirm a finished task · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="confirm lk-open" data-screen-code="BM-32">
  <h1 tabindex="-1" bind:this={head}>Confirm a finished task</h1>
  {#if lost}<p class="notice" role="alert">MCSA didn't answer, so this may not have been saved. When you have signal, open this page again to see.</p>
  {:else if form && 'message' in form}<p class="notice" role="alert">{form.message}</p>
  {:else if said}<p class="notice" role="status">{said}</p>
  {:else if form && 'done' in form}<p class="notice" role="status">Confirmed. He can see it.</p>{/if}
  {#if !data.signedIn}
    <p>If you walk with men as their grootman, or co-signed a brother's Plan, what they finished shows here once you're signed in.</p>
    <a class="lk-btn wide" href="/signin?next=/better-man/tasks/confirm" data-sveltekit-reload>Sign in</a>
  {:else if data.failed}<p role="status">This can't load right now. Try again in a moment.</p>
  {:else if !data.tasks.length && !data.steps.length}<p>Nothing to confirm right now.</p>
  {:else}
    {#if data.steps.length}<ul>{#each data.steps as s (s.id)}<li data-step={s.id}><h2>{s.title}</h2><p class="meta">{s.handle} says he did the step you co-signed.</p><div class="row"><a class="lk-btn" href="/cosign/{s.id}" data-sveltekit-preload-data="off" aria-label="Look and confirm: {s.title}">Look and confirm</a></div></li>{/each}</ul>{/if}
    <ul>
      {#each data.tasks as t (t.id)}
        <li data-task={t.id}>
          <h2>{t.line}</h2>
          <p class="meta">{t.kind}. {t.handle} says it is done.</p>
          <div class="row">
            <form method="POST" action="?/confirm" use:enhance={send(t.handle)}><input type="hidden" name="task" value={t.id} /><input type="hidden" name="pair" value={t.mentorshipId} /><button class="lk-btn" disabled={busy} aria-label="Confirm he did it: {t.line}">Confirm he did it</button></form>
            <a class="lk-btn ghost" href="/grootman/{t.mentorshipId}" aria-label="Not yet, open {t.handle}'s page">Not yet</a>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
  <p class="meta">You only hear that a task is done if he chose to let you know. "Not yet" is not saved, and he is not told.</p>
  <p class="links"><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .confirm { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, p { margin: 0; }
  p a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--lk-hair); }
  li { border-top: 1px solid var(--lk-hair); }
  .one { display: flex; flex-direction: column; gap: 4px; min-height: 48px; padding: 16px 0; color: inherit; text-decoration: none; overflow-wrap: anywhere; }
  .one b { font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-ink); }
  .one span { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .links { display: flex; flex-wrap: wrap; gap: 4px 18px; }
  h1, h2, p { margin: 0; }
  h1:focus { outline: none; }
  h2 { font-size: calc(17px * var(--lk-a)); overflow-wrap: anywhere; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .notice { padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
