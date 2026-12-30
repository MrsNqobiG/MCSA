<!-- PF-01 How others see me. F3 (22 Dec 2026): his real profile, from the same readers another man's phone uses. Each part says
     where to change it. F23: the crew-mate view, and his province and languages.
     G114 (docs/design/fire-2026-12-25): open; the part other men see is his card, so it keeps one (operator, 26 Dec). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { PROFILE_SETTINGS } from '$lib/profile-settings.js';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { loadPublicFace } from '$lib/progress-client';

  const copy = PROFILE_SETTINGS.pf01;
  let as = $state<'anyone' | 'crew'>('anyone');
  let got = $state<Awaited<ReturnType<typeof loadPublicFace>> | null>(null);
  async function load() { got = null; got = await loadPublicFace(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="PF-01" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{as === 'crew' ? copy.leadCrew : copy.lead}</p>
    {#if got?.state === 'ok'}
      {@const f = got.face}
      <section class="panel who">
        <span class={[f.scene && 'lk-scene']} data-backdrop={f.scene}><img src={stockAvatar(f.handle)} alt="" width="96" height="96"/></span>
        <p class="name">{f.handle}</p>
        {#if presetSrc(f.avatarRecipe)}<p class="meta" data-not-yet>Other men see this picture. The one you picked shows on your own screens only.</p>{/if}
      </section>
      <fieldset class="panel who-as">
        <legend>Seen by</legend>
        <label><input type="radio" name="as" value="anyone" bind:group={as}/> Any man on MCSA</label>
        <label><input type="radio" name="as" value="crew" bind:group={as}/> A man in your crew</label>
      </fieldset>
        {#if as === 'crew'}
          <section class="panel" data-part="crew">
            <h2>Your crew</h2>
            {#each f.crews as c (c.id)}<p><a href="/crews/{c.id}">{c.name}</a> <span class="meta">{c.hidden ? 'Your name is off the list, the goal and the huddle. It still shows on your messages.' : 'They see your name, your messages, when you finish the week’s goal, when it is your turn to open the huddle, and your award if you turned awards on.'}</span></p>{:else}<p>You are not in a crew.</p>{/each}
            <p class="meta">Everything below looks the same to them. {f.crews.length ? 'You hide or show your row on the crew’s own page.' : ''}</p>
          </section>
        {/if}
      <section class="panel" data-part="about">
        <h2>Province and languages</h2>
        <p>{f.province ?? 'Province not shown.'}</p>
        <p>{f.languages.length ? 'Speaks ' + f.languages.join(', ') : 'Languages not shown.'}</p>
        <a class="quiet" href="/profile/edit">Change these</a>
      </section>
      <section class="panel" data-part="aims">
        <h2>Working towards</h2>
        <p>{f.aims.labels.length && (f.aims.who === 'everyone' || (f.aims.who === 'crews' && as === 'crew')) ? f.aims.labels.join(', ') : 'Not shown.'}</p>
        <a class="quiet" href="/profile/aims">Change these</a>
      </section>
      <section class="panel" data-part="rooms">
        <h2>Rooms</h2>
        <p>{f.rooms.length ? f.rooms.join(', ') : 'None shown.'}</p>
        <a class="quiet" href="/profile/edit">Choose which rooms show</a>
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
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  .who-as { border: 0; margin: 0; min-width: 0; }
  .who-as legend { padding: 0; float: left; font-weight: 700; }
  .who-as label { clear: both; min-height: 48px; display: flex; align-items: center; gap: 12px; }
  .who-as input { width: 24px; height: 24px; margin: 0; flex: none; accent-color: var(--t-accent); }
  .who { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); border-top: 0; align-items: center; text-align: center; }
  img { border-radius: 50%; }
  .panel .name { font: 500 calc(32px * var(--lk-a)) / 1.1 var(--lk-display); }
  .panel p { margin: 0; overflow-wrap: anywhere; line-height: 1.5; }
  .panel p a { color: var(--t-text); min-height: 48px; display: inline-flex; align-items: center; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
</style>
