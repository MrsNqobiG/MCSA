<svelte:options css="injected" />
<!-- R6: A14 Profile in the approved look. Session C's real data (build/screens: v.profileName, v.profileMeta) is read
     first; the design's own words are the fallback, exactly as their copy seams do. Today's content and order: avatar with his mood ring, handle line, the
     no-streaks line, the three numbers, My rooms, then the list from My grootman to Settings. Best experience: a
     candle-lit band behind the avatar; the other modes: a warm tone. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Brand from '$lib/look/Brand.svelte';
  import Photo from '$lib/look/Photo.svelte';
  let { v } = $props();
</script>

<div class="lk lk-open" data-screen-label="A14 Profile" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="band"><Photo slot="profile-band" w={720} h={400} eager /><span class="bmark"><Brand size={30} /></span></div>
    <div class="me">
      <span class:lk-scene={v.scene} data-backdrop={v.scene}><span class="ring" style:--ring={v.mood.color}><img src={v.heroAv} alt="" width="168" height="168" /></span></span>
      <div class="lk-title" role="heading" aria-level="1">{v.profileName ?? 'RiseTogether'}</div>
      <p class="lk-meta handle">{v.profileMeta ?? '@rise_bro · here since May 2026 · Gauteng'}</p>
      {#if v.streakMarks.length}<div class="streak" aria-hidden="true">{#each v.streakMarks as s}<i style:background={s.color}></i>{/each}</div>{/if}
      <p class="lk-meta">{v.streakLabel}</p>
    </div>
    <div class="stats">
      {#each v.stats as st}<div><b>{st.n}</b><span>{st.label}</span></div>{/each}
    </div>
    <div class="lk-sec"><h2>My rooms</h2></div>
    <div class="lk-chips">
      {#each v.myRooms as r}
        <button class="lk-chip" data-action="r.open" onclick={r.open}>{r.name}<span class="lk-stack">{#each r.avs as a}<img src={a} alt="" width="22" height="22" />{/each}</span></button>
      {/each}
    </div>
    <div class="lk-rows list">
      <button class="lk-row" data-action="goBigBro" onclick={v.goBigBro}><img class="lk-av" src="/avatars/a9.png" alt="" width="44" height="44" /><span class="tx"><b>My grootman</b><small>{v.profileName ? 'The man who walks beside you' : 'James · next call Thursday'}</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      {#if v.profileName}<!-- F105: signed in, the row opens the real count; signed out it stays the design's sample screen -->
        <a class="lk-row" href="/majita/map" data-action="goMap" data-map-link><span class="lead"><Icon name="map" /></span><span class="tx"><b>Majita across SA</b></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span></a>
      {:else}
        <button class="lk-row" data-action="goMap" onclick={v.goMap}><span class="lead"><Icon name="map" /></span><span class="tx"><b>Majita across SA</b></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      {/if}
      <button class="lk-row" data-action="goExperts" onclick={v.goExperts}><span class="lead"><Icon name="badge" /></span><span class="tx"><b>Find an expert</b><small>Verified, free, funded by MCSA</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <a class="lk-row" href="/profile/edit" data-edit-link><span class="lead"><Icon name="user" /></span><span class="tx"><b>Edit profile</b><small>Your avatar, and which rooms others see</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      {#each [['calendar', '/profile/days', 'Days you showed up'], ['flag', '/profile/milestones', 'My milestones'], ['heart', '/profile/awards', 'My awards'], ['star', '/profile/man-power', 'My Man Power'], ['user', '/profile/preview', 'How others see me']] as [icon, href, name]}<a class="lk-row" {href}><span class="lead"><Icon name={icon} /></span><span class="tx"><b>{name}</b></span><span class="chev"><Icon name="chevron" size={18} /></span></a>{/each}
      <a class="lk-row" href="/shoutouts"><span class="lead"><Icon name="star" /></span><span class="tx"><b>Your shoutouts</b><small>Only you see them, until you show one</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      <a class="lk-row" href="/profile/pros" data-pros-link><span class="lead"><Icon name="calendar" /></span><span class="tx"><b>My pros and bookings</b><small>Your sessions, in one place</small></span><span class="chev"><Icon name="chevron" size={18} /></span></a>
      <button class="lk-row" data-action="goSaved" onclick={v.goSaved}><span class="lead"><Icon name="bookmark" /></span><span class="tx"><b>Saved</b><small>Only you can see this</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <button class="lk-row" data-action="goLearn" onclick={v.goLearn}><span class="lead"><Icon name="book" /></span><span class="tx"><b>Learn</b><small>{v.learnSummary}</small></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <button class="lk-row" data-action="goPrivacy" onclick={v.goPrivacy}><span class="lead"><Icon name="shield" /></span><span class="tx"><b>Your data. Your call.</b></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
      <button class="lk-row" data-action="goSettings" onclick={v.goSettings}><span class="lead"><Icon name="settings" /></span><span class="tx"><b>Settings</b></span><span class="chev"><Icon name="chevron" size={18} /></span></button>
    </div>
  </div>
</div>

<style>
  .band { position: relative; isolation: isolate; height: calc(176px + 48px * var(--lk-a)); overflow: hidden; background: var(--t-wash); background-image: var(--lk-wash); }
  .bmark { position: absolute; z-index: 3; top: 48px; left: 16px; padding: 2px 10px 2px 6px; border-radius: var(--lk-radius-btn); background: color-mix(in srgb, var(--t-page) 88%, transparent); }
  /* the avatar sits on its own layer above the band, never cut by it (the overlap the operator rejected, 11 Nov) */
  .me { position: relative; z-index: 2; padding: 0 var(--lk-m); margin-top: -92px; display: flex; flex-direction: column; gap: 4px; }
  .ring { display: block; width: 176px; height: 176px; border-radius: 50%; padding: 4px; background: var(--ring); box-shadow: 0 0 0 4px var(--t-page); margin-bottom: 10px; }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .handle { margin-top: 6px; }
  .streak { display: flex; gap: var(--rel-xs); margin-top: 4px; }
  .streak i { width: 22px; height: 9px; border-radius: 3px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 24px var(--lk-m) 0; padding-block: 4px; border-block: 1px solid var(--lk-hair); }
  .stats div { padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 2px; }
  .stats div + div { border-left: 1px solid var(--lk-hair); }
  .stats b { font: 500 calc(36px * var(--lk-a)) / 1 var(--lk-display); color: var(--t-text); font-variant-numeric: lining-nums tabular-nums; }
  .stats span { font-size: calc(12.5px * var(--lk-a)); color: var(--t-muted); }
  .me .lk-title { font-size: min(calc(40px * var(--lk-a)), 15vw); /* a name is not broken to make it bigger */ overflow-wrap: anywhere; }
  .list { margin-top: 24px; border-top: 1px solid var(--lk-hair); }
  .list .lk-row { padding-inline: var(--lk-m); }
</style>
