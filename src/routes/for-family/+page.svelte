<!-- ON-32 For the people who love him (public page; Batch 03, reviewed 19 Dec 2026). No account, nothing stored, no
     sign-up asked. ⟦COPY-UNREVIEWED⟧ — the copy lives here, not in config/onboarding.v0.json, because that file's on32
     block (another review group) carries claims we cannot source.
     How to notice and how to talk: ⟦CLINICIAN-UNSIGNED⟧, shown as a draft (L1105; the operator's order of 27 Dec).
     Removed from Gemini's version: the Crisis team's PlainNumbersBlock (replaced by the plain link to /help); "free, sponsor-funded
     sessions" and "MCSA never reports on him" (not sourced); a "shared" message shown even when sharing failed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import FamilyGuidance from '$lib/look/FamilyGuidance.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  let mounted = $state(false);
  let shareLine = $state('');
  onMount(() => { mounted = true; });

  async function shareWithHim() {
    const url = window.location.origin + '/';
    const text = "Men's Conference SA — a community for men in South Africa. No real names.";
    try {
      if (navigator.share) {
        await navigator.share({ title: "Men's Conference SA", text, url });
        shareLine = 'Shared.';
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} ${url}`);
        shareLine = 'Link copied. Paste it wherever you talk to him.';
        return;
      }
      shareLine = `This phone can't share from here. The address is ${url}`;
    } catch {
      shareLine = `Not shared. The address is ${url}`;
    }
  }
</script>

<svelte:head><title>For the people who love him · Men's Conference SA</title><meta name="description" content="For partners, family and friends worried about a man in their life. You don't need an account." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="family" data-screen-code="ON-32">
    <h1>For the people who love him</h1>
    <p class="lede">For partners, family and friends worried about a man in their life. You don't need an account, and this page keeps nothing about you.</p>

    <section class="panel plain" data-plain="" aria-labelledby="on32-danger-h">
      <h2 id="on32-danger-h">If he might be in danger right now</h2>
      <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
    </section>

    <FamilyGuidance parts={['notice', 'urgent', 'talk', 'you']} />

    <section class="panel" aria-labelledby="on32-what-h">
      <h2 id="on32-what-h">What Men's Conference SA is</h2>
      <p class="body">A community for men in South Africa, 18 and over. Nobody needs his real name to join, and joining is always his own choice.</p>
      <button type="button" class="lk-btn wide" data-action="on32.share" disabled={!mounted} onclick={shareWithHim}>Share MCSA with him</button>
      {#if shareLine}
        <p class="meta" role="status" aria-live="polite">{shareLine}</p>
      {/if}
    </section>

    <nav class="acts" aria-label="More">
      <a class="lk-btn ghost wide" href="/directory">Find services near you</a>
    </nav>
  </main>
</LookPage>

<style>
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.plain { box-shadow: none; border: 2px solid var(--t-text); font-family: system-ui, -apple-system, sans-serif; }
  .panel.plain h2 { font: 700 calc(17px * var(--lk-a)) / 1.3 system-ui, -apple-system, sans-serif; letter-spacing: 0; text-transform: none; color: var(--t-text); margin: 0; }
  .body { margin: 0; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .help-out { margin: 0; }
  .help-out a { min-height: 52px; padding: 12px 16px; border-radius: 3px; background: var(--t-text); color: var(--t-surface); font: 700 calc(15.5px * var(--lk-a)) / 1.2 system-ui, -apple-system, sans-serif; text-decoration: none; display: flex; align-items: center; justify-content: center; text-align: center; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
