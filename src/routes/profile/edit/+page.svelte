<!-- N14 Edit profile (first drafted by Gemini, batch 09; recovered 22 Dec 2026, G36). Real today: his avatar and which rooms
     other men see. F23: province and languages too. A bio waits for the
     operator: the data rules say a profile holds fixed choices only, never free text.
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ProfileDetails from '$lib/components/ProfileDetails.svelte';
  import RoomSwitches from '$lib/components/RoomSwitches.svelte';
  import { presetSrc } from '$lib/avatar-describe.js';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let known = $state(false), details = $state(false);
  let handle = $state('');
  let avatar = $state<string | null>(null);

  onMount(async () => {
    try {
      const me = await (await fetch('/api/me', { signal: AbortSignal.timeout(12_000) })).json();
      if (me?.signedIn === true) { handle = String(me.handle ?? ''); avatar = presetSrc(me.avatarRecipe) || null; }
    } catch { /* the rooms below say what happened */ }
    known = true;
  });
</script>

<svelte:head><title>Edit profile · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="edit lk-open" data-screen-code="N14" data-state={view}>
    <h1>Edit profile</h1>
    <!-- F517: the links come first, and each part below is shown once the one above it is there: a late one pushed the room
         switches down under his finger, and the wrong room could go on his profile -->
    <nav aria-label="Your profile">
      <a class="back" href="/profile/preview">See how others see you</a>
      <a class="back" href="/profile/aims">What are you working towards?</a>
      <a class="back" href="/?screen=profile">Back to my profile</a>
    </nav>
    {#if handle}
      <section class="panel" aria-label="Your handle and avatar">
        <div class="me">
          {#if avatar}<img src={avatar} alt="Your avatar" width="64" height="64" />{/if}
          <p class="who">{handle}</p>
        </div>
        <p>Your handle can't be changed yet.</p>
        <a class="lk-btn wide" href="/?screen=avatar">{avatar ? 'Change my avatar' : 'Choose an avatar'}</a>
        <a class="lk-btn ghost wide" href="/avatar/gallery">See all the avatars</a>
      </section>
    {/if}

    {#if view !== 'signed_out'}<section aria-labelledby="n14-about">
      <h2 id="n14-about">About you</h2>
      <ProfileDetails after={known} bind:there={details}/>
    </section>{/if}

    <section aria-labelledby="n14-rooms">
      <h2 id="n14-rooms">Rooms on your profile</h2>
      <p class="small">When a room is on, other men can see on your profile that you are in it.</p>
      <RoomSwitches key="showOnProfile" after={known && details} bind:view signedOut="Sign in to edit your profile." empty="No rooms to show yet." />
      <p class="small">Private Firesides, and rooms that could say something about your health or faith, are never shown on a profile.</p>
    </section>

  </main>
</LookPage>

<style>
  .edit { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  .me { display: flex; align-items: center; gap: 14px; }
  .me img { flex: none; border-radius: 50%; }
  .who { min-width: 0; overflow-wrap: anywhere; font: 500 calc(32px * var(--lk-a)) / 1.1 var(--lk-display); }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .small { color: var(--t-muted); margin: 0; }
  nav { display: flex; flex-direction: column; align-items: flex-start; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
