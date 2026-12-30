<script lang="ts">
  // L433 — co-sign one man's shared goals. Website look. Help first. He co-signs or suggests one line; he can never edit
  // or block a goal. He sees only what the man chose to share: the goal, its step, and how many days he showed up.
  import HelpLink from '$lib/HelpLink.svelte';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  let { data, form } = $props();
  onMount(() => { if (form?.message) document.getElementById('gm-said')?.focus(); }); // the page loads anew after a form: said only if it has the focus
</script>

<svelte:head><title>{data.handle} · co-sign · Men's Conference SA</title></svelte:head>

<HelpLink />

<div class="phone page">
<main class="gm">
  <p class="gm-eyebrow"><a href="/grootman" class="gm-back">Your men</a></p>
  <h1 class="gm-h1">{data.handle}</h1>
  <p class="gm-lede">The goals he chose to share with you. Co-sign one, or suggest a single line. You can't change or stop his goal — it's his.</p>

  <p class="gm-status" id="gm-said" role="status" aria-live="polite" tabindex="-1">{form?.message ?? ''}</p>

  {#if data.shares.length === 0}
    <p class="gm-empty">He hasn't shared a goal yet. When he does, it shows here for you to co-sign.</p>
  {:else}
    <ul class="gm-goals">
      {#each data.shares as s (s.shareId)}
        <li class="gm-goal">
          <p class="gm-meta">{s.daysShowedUp === 1 ? '1 day' : `${s.daysShowedUp} days`} he showed up</p>
          <h2 class="gm-title"><a href="/grootman/{page.params.id}/cosign/{s.shareId}">{s.title}</a></h2>
          {#if s.since}<p class="gm-meta">Shared {s.since}</p>{/if}
          <p class="gm-step">{s.step}</p>
          {#if s.cosignedAt}
            <p class="gm-done">You co-signed this.</p>
          {:else if s.titleLost || s.stepLost}
            <p class="gm-step">These words could not be opened, so you can't answer them now. The fault is on our side. If this stays, ask him to stop sharing it and then share it again.</p><!-- ⟦COPY-UNREVIEWED⟧ -->
          {:else}
            <form method="POST" action="?/cosign" class="gm-act">
              <input type="hidden" name="shareId" value={s.shareId} />
              <button class="gm-primary">Co-sign this goal</button>
            </form>
          {/if}
          {#if s.tweakLost}
            <p class="gm-tweak">What you suggested could not be opened. The fault is on our side.</p>
          {:else if s.tweak}
            <p class="gm-tweak">Your suggestion: {s.tweak}</p>
          {:else if !s.titleLost && !s.stepLost}
            <form method="POST" action="?/tweak" class="gm-tweakform">
              <label for="line-{s.shareId}">Suggest one line (optional)</label>
              <input id="line-{s.shareId}" name="line" maxlength="300" value={form && 'line' in form && form.shareId === s.shareId ? form.line : ''} />
              <input type="hidden" name="shareId" value={s.shareId} />
              <button class="gm-ghost">Suggest a tweak</button>
            </form>
          {:else if form && 'line' in form && form.shareId === s.shareId && form.line}
            <p class="gm-step">Not sent. Your line was: {form.line}</p><!-- ⟦COPY-UNREVIEWED⟧ -->
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</main>
</div>

<style>
  .page { min-height: 100vh; background: var(--w-ink); }
  .gm { max-width: 640px; margin: 0 auto; padding: 8px 18px 48px; font-family: 'DM Sans', system-ui, sans-serif; color: var(--w-paper); }
  .gm-eyebrow { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 12px; margin: 18px 0 0; }
  .gm-back { color: var(--w-ember-text); text-decoration: none; display: inline-flex; min-height: 44px; align-items: center; }
  .gm-h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 40px; line-height: 1; margin: 0; }
  .gm-lede { color: var(--w-sand); font-size: 15px; line-height: 1.5; margin: 0.5em 0 0; }
  .gm-status { min-height: 1.4em; font-weight: 600; color: var(--w-glow); }
  .gm-empty { color: var(--w-sand); font-size: 16px; margin-top: 20px; }
  .gm-goals { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-direction: column; gap: 16px; }
  .gm-goal { border-top: 1px solid var(--t-line); padding-top: 14px; }
  .gm-meta { font-family: 'Montserrat', sans-serif; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--w-ember-text); margin: 0; }
  .gm-title { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 26px; line-height: 1.05; margin: 4px 0; color: var(--w-paper); }
  .gm-title a { color: inherit; display: inline-block; min-height: 48px; }
  .gm-step { font-size: 16px; color: var(--w-sand); margin: 0 0 12px; overflow-wrap: anywhere; }
  .gm-done { font-weight: 600; color: var(--w-glow); }
  .gm-tweak { font-size: 15px; color: var(--w-sand); margin-top: 10px; }
  .gm-tweakform { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  .gm-tweakform label { font-weight: 600; font-size: 14px; color: var(--w-sand); }
  .gm-tweakform input { font: inherit; font-size: 16px; padding: 10px; min-height: 48px; box-sizing: border-box; width: 100%; border: 1.5px solid var(--t-line); border-radius: 3px; background: var(--w-ink-3); color: var(--w-paper); }
  button { min-height: 52px; padding: 0 22px; font-family: 'Montserrat', sans-serif; font-weight: 700; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; border: 0; border-radius: 3px; cursor: pointer; }
  .gm-primary { background: var(--w-ember); color: var(--w-on-ember); }
  .gm-ghost { background: var(--w-ink-3); color: var(--w-paper); align-self: flex-start; }
</style>
