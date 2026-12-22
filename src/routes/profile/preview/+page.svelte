<!-- PF-01 How others see me. F3 (22 Dec 2026): his real profile, from the same readers another man's phone uses. Each part says
     where to change it. The crew-mate view joins this page with crews. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { PROFILE_SETTINGS } from '$lib/profile-settings.js';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { loadPublicFace } from '$lib/progress-client';

  const copy = PROFILE_SETTINGS.pf01;
  let got = $state<Awaited<ReturnType<typeof loadPublicFace>> | null>(null);
  async function load() { got = null; got = await loadPublicFace(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code="PF-01" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      {@const f = got.face}
      <section class="panel who">
        <img src={stockAvatar(f.handle)} alt="" width="96" height="96"/>
        <p class="name">{f.handle}</p>
        {#if presetSrc(f.avatarRecipe)}<p class="meta" data-not-yet>Other men see this picture. The one you picked shows on your own screens only.</p>{/if}
      </section>
      <section class="panel" data-part="rooms">
        <h2>Rooms</h2>
        <p>{f.rooms.length ? f.rooms.join(', ') : 'None shown.'}</p>
        <p class="meta">You choose this in each room, under Room settings.</p>
      </section>
      <section class="panel" data-part="shoutouts">
        <h2>Shoutouts</h2>
        {#each f.shoutouts as s, i (i)}<p>“{s.line}” <span class="meta">{s.from}</span></p>{:else}<p>None shown.</p>{/each}
        <a class="quiet" href="/shoutouts">Choose which ones show</a>
      </section>
      <section class="panel" data-part="posts">
        <h2>Recent posts</h2>
        {#each f.posts as p (p.id)}<p><a href="/posts/{p.id}">{p.body.length > 120 ? p.body.slice(0, 120) + '…' : p.body}</a> <span class="meta">{p.room}</span></p>{:else}<p>None shown.</p>{/each}
        <p class="meta">Only posts you made for everyone. You can edit or delete a post on its own page.</p>
      </section>
      <p class="meta">{copy.neverShownNote}</p>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your profile" retry={load}/>
    {/if}
    <a class="quiet" href="/?screen=profile">Back to my profile</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  .who { align-items: center; text-align: center; }
  img { border-radius: 50%; }
  .name { font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel p { margin: 0; overflow-wrap: anywhere; line-height: 1.5; }
  .panel p a { color: var(--t-text); }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
</style>
