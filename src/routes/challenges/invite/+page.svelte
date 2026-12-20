<!-- Batch 05 · MJ-26 Challenge invite (rival Fireside) [D].
     Built with LookPage + kit (Toaster, toast).
     Equal-weight Accept and Decline (no penalty; declined challenges hidden from leaderboard, Δ145).
     Reviewed 19 Dec: demo only — accepting or declining sends nothing, and the words say so. -->
<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';

  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
  const fromName = $derived((page.url.searchParams.get('from') ?? 'Fatherhood').trim().slice(0, 48) || 'Fatherhood');
  const themeName = $derived((page.url.searchParams.get('theme') ?? 'Soccer match').trim().slice(0, 40) || 'Soccer match');
  const inviteState = $derived(page.url.searchParams.get('state') ?? 'open');

  let declined = $state(false);

  async function acceptInvite() {
    toast('Demo only: nothing was sent. Showing the next step.', { kind: 'info' });
    await goto(`/challenges/join?sideA=${encodeURIComponent(fromName)}&sideB=Money+%26+Hustle&theme=${encodeURIComponent(themeName)}`);
  }

  function declineInvite() {
    declined = true;
    toast('Demo only: nothing was sent.', { kind: 'info' });
  }
</script>

<svelte:head><title>Challenge invite · Fireside challenges</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="inv" data-screen-code="MJ-26" data-invite-state={declined ? 'declined' : inviteState}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{fromName} challenges you to a {themeName}</h1>

    {#if inviteState === 'already_live'}
      <section class="panel" role="status">
        <p><strong>Your Fireside is already in a challenge.</strong></p>
        <p class="meta">Only one challenge runs at a time, so this invite cannot be accepted right now.</p>
      </section>
    {:else if inviteState === 'expired'}
      <section class="panel" role="status">
        <p><strong>This challenge invite has expired.</strong></p>
      </section>
    {:else if declined}
      <section class="panel" role="status" aria-live="polite">
        <p><strong>Declined with no penalty (demo — nothing was sent).</strong></p>
        <p class="meta">Declined challenges stay hidden from the leaderboard (Δ145).</p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else}
      <section class="panel highlight">
        <p class="body">Runs for {ch.durationDays} days starting as soon as you accept. Declining costs nothing and is never shown on the leaderboard.</p>
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="mj26.accept" onclick={acceptInvite}>
            Accept challenge
          </button>
          <button type="button" class="lk-btn ghost wide" data-action="mj26.decline" onclick={declineInvite}>
            Decline challenge
          </button>
        </div>
      </section>
    {/if}

    <p class="meta">Who accepts for a Fireside: {ch.whoAcceptsOpen}</p>
  </main>
</LookPage>
<Toaster/>

<style>
  .inv { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .body, .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
