<!-- R6: A4 Majita (home feed), since 25 Dec round the fire (docs/design/fire-2026-12-25): the fire and six of the posts below, then
     everything Home had, in the order it had it. Every word, control and handler are today's, read from the same view model (v) the generated screen used; only the look is
     new. data-action names are unchanged, so the wiring and the tests that drive it still hold. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import EmptyCard from '$lib/look/EmptyCard.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  import Face from '$lib/look/Face.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import Brand from '$lib/look/Brand.svelte';
  let { v } = $props();
  const Fire = () => import('$lib/look/FireRing.svelte');
  const Today = () => import('$lib/look/TodayCard.svelte');
  const After = () => import('$lib/look/AfterCheckin.svelte');
  /** @type {HTMLElement} */ let list;
  const rest = (/** @type {string} */ id) => { const row = [...list.querySelectorAll('.post')].find((r) => /** @type {HTMLElement} */ (r).dataset.post === id); row?.scrollIntoView(); /** @type {HTMLElement | undefined} */ (row)?.focus({ preventScroll: true }); };
</script>

<div class="lk lk-open" data-screen-label="A4 Home feed" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="scene">
      <div class="back" aria-hidden="true"><Photo slot="room-faith" w={340} h={420} eager /></div>
      <div class="lk-head">
        <div class="top">
          <Brand size={32} />
          <span class="grow"></span>
          <button class="lk-ibtn flat" data-action="goSearch" onclick={v.goSearch} aria-label={v.a11y.search}><Icon name="search" /></button>
          <button class="lk-ibtn flat" data-action="goNotifs" onclick={v.goNotifs} aria-label={v.a11y.notifications}><Icon name="bell" /></button>
          <button class="lk-ibtn fill" data-action="goComposer" onclick={v.goComposer} aria-label="+"><Icon name="plus" /></button>
        </div>
        <div class="lk-title" role="heading" aria-level="1">Majita</div><p class="lk-hand">{v.homeSub}</p>
      </div>
      <div class="fire">{#await Fire() then F}<F.default posts={v.posts} waiting={v.feed === 'waiting' || v.feed === 'again'} {rest} />{:catch}<!-- the list below has every post -->{/await}</div>
    </div>

    {#if v.his}{#await Today() then T}<T.default busy={!!v.after} />{:catch}<p class="lk-note">We could not get what is waiting for you. Check your signal.</p>{/await}{/if}
    <button class="strip today" data-action="openCheckin" onclick={v.openCheckin}>
      <span class="hero" style:--ring={v.mood.color}><img src={v.heroAv} alt="" width="48" height="48" /></span>
      <span class="words">
        <span class="ct">{v.checkinTitle}</span>
        <span class="streak">
          {#each v.streakMarks as s}<i style:background={s.color}></i>{/each}
          <span class="lk-meta">{v.streakLabel}</span>
        </span>
      </span>
      {#if v.mood.label}<span class="mood"><Face id={v.mood.id} color={v.mood.color} />{v.mood.label}</span>{/if}
    </button>
    {#if v.after}{#await After() then A}<A.default fresh={v.fresh} pros={v.goExperts} rooms={v.goRooms} write={v.goComposer} words={v.text} say={v.onText} newDay={v.newDay} />{:catch}{/await}{/if}

    <button class="strip learn" data-action="goLearn" onclick={v.goLearn}>
      <span class="bk"><Icon name="book" /></span>
      <span class="words"><span class="lk-meta">Learn · 3 minutes</span><span class="lt">{v.learnNext.title}</span></span>
      <span class="marks" aria-hidden="true">{#each v.learnNext.marks as lm}<i style:background={lm}></i>{/each}</span>
    </button>
    <nav class="lk-chips doors" aria-label="More in Majita"><a class="lk-chip" href="/majita/week">Your week</a><a class="lk-chip" href="/wins">Wins wall</a><a class="lk-chip" href="/pass-it-down">Pass it down</a><a class="lk-chip" href="/majita/new-brothers">New majita</a><a class="lk-chip" href="/crews">Crews</a><a class="lk-chip" href="/challenges">Challenges</a></nav>

    {#if v.feed === 'kept'}<p class="lk-note" role="status">We could not get new posts. These are the ones this phone last saw, {v.keptWhen}.</p>{/if}
    <div class="thread" role="list" bind:this={list}>
    {#each v.posts as p}
      <div class="post" role="listitem" tabindex="-1" data-post={p.id}>
        <span class="ring" style:--ring={p.mood}><img class="lk-av" src={p.av} alt="" width="48" height="48" /></span>
        <div class="col">
          <div class="meta">
            <button class="name" data-action="p.openMember" onclick={p.openMember}>{p.name}</button>
            {#if p.expert}<span class="verified">Verified</span>{/if}
            <span class="dot" aria-hidden="true">·</span>
            <button class="room" data-action="p.openRoom" onclick={p.openRoom}>{p.room}</button>
            <span class="dot" aria-hidden="true">·</span>
            <span class="time">{p.time}</span>
          </div>
          {#if p.kept}<p class="body">{p.text}</p>{:else}<button class="body" data-action="p.open" onclick={p.open}>{p.text}</button>{/if}
          {#if p.rally && !p.kept}
            <button class="rally" data-action="p.open" onclick={p.open}>
              <span class="faces">{#each p.rallyAvs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
              <span class="rl">{p.rallyLabel}</span><span class="open">Words open here ›</span>
            </button>
          {/if}
          {#if p.kept}<!-- nothing to press: it could not be saved -->{:else if p.pending}<p class="lk-meta">{p.says ? p.says : p.savedAs ? 'Posted.' : p.again ? 'Not posted.' : 'Sending…'}</p>{#if p.takeBack}<button class="report" data-action="takeBack" onclick={p.takeBack}>Take it back</button>{/if}{#if p.again}<button class="report" data-action="again" onclick={p.again}>Try again</button><button class="report" data-action="drop" onclick={p.drop}>Remove</button>{/if}{:else}<div class="acts">
            <button class="lk-act react" class:on={p.respectBorder === 'var(--t-text)'} aria-pressed={p.respectBorder === 'var(--t-text)'} data-action="p.respect" onclick={p.respect}>
              <span class="rw">Respect</span>{#if p.respectN !== null}<span class="n">{p.respectN}</span>{/if}
              {#if p.respectAvs.length}<span class="faces">{#each p.respectAvs as a}<img src={a} alt="" width="20" height="20" />{/each}</span>{/if}
            </button>
            <button class="lk-act react" class:on={p.solBorder === 'var(--t-text)'} aria-pressed={p.solBorder === 'var(--t-text)'} data-action="p.solidarity" onclick={p.solidarity}>
              <span class="rw">Solidarity</span>{#if p.solN !== null}<span class="n">{p.solN}</span>{/if}
              {#if p.solAvs.length}<span class="faces">{#each p.solAvs as a}<img src={a} alt="" width="20" height="20" />{/each}</span>{/if}
            </button>
            {#if p.save}<button class="lk-act quiet save" class:on={p.saved} aria-pressed={!!p.saved} data-action="p.save" onclick={p.save}><Icon name="bookmark" size={17} /><span class="rw">{C.saveLabel.value}</span></button>{/if}
            <button class="lk-act quiet" data-action="p.report" onclick={p.report}><Icon name="flag" size={17} />Report</button>
          </div>
          {#if p.stickers?.length}
            <!-- session C (L625): sticker counts per category on real posts; a word and a number, never an icon alone -->
            <ul class="stk" aria-label="Stickers on this post">{#each p.stickers as st}<li>{st.label}{#if st.n !== null}{' '}<b>{st.n}</b>{/if}</li>{/each}</ul>
          {/if}
          <div class="acts">
            <button class="lk-act quiet" data-action="p.sticker" onclick={p.sticker}>Sticker</button>
            {#if p.canRequest}<button class="lk-act quiet" class:mine={p.reqBorder === 'var(--t-text)'} data-action="p.requestRally" onclick={p.requestRally}><Icon name="users" size={17} />{p.reqLabel}</button>{/if}
          </div>
          {/if}
          {#if p.showReq && !p.kept}<div class="req lk-meta"><i></i>{p.reqStatus}</div>{/if}
        </div>
      </div>
    {/each}
    </div>
    <div class="feed" role="status">
      {#if v.feed === 'again' || (v.feed === 'waiting' && !v.posts.length)}<p class="lk-note">Getting the posts…</p>
      {:else if v.feed === 'signed_out'}<p class="lk-note">You are signed out. <a href="/signin">Sign in</a> to see the posts.</p>
      {:else if v.feed === 'failed'}<p class="lk-note">We could not get the posts. Check your signal and try again.</p>
      {:else if v.older === 'failed' || v.older === 'busy'}<p class="lk-note">We could not get older posts. {v.older === 'busy' ? 'Try again in a few minutes.' : 'Check your signal and try again.'}</p>
      {:else if v.older === 'again'}<p class="lk-note">Getting older posts…</p>
      {:else if v.feed === 'ready' && v.posts.length && !v.older}<p class="lk-note">You're up to date. There are no older posts.</p>{/if}
    </div>
    {#if v.feed === 'ready' && v.older}<button class="lk-btn again" aria-disabled={v.older === 'again'} data-action="loadOlder" onclick={v.loadOlder}>Show older posts</button>{/if}
    {#if v.feed === 'failed' || v.feed === 'kept' || v.feed === 'again'}<button class="lk-btn again" aria-disabled={v.feed === 'again'} data-action="loadFeed" onclick={v.loadFeed}>Try again</button>
    {:else if v.feed === 'ready' && !v.posts.length}<EmptyCard text="No posts yet. Find your Fireside, or write the first one." action="findRooms" cta="Find your Fireside" onclick={v.findRooms}>{#snippet mark()}<Icon name="users" size={26} />{/snippet}</EmptyCard>{/if}
    <p class="lk-note">Your rooms first, newest first. Nothing here is ranked.</p>
  </div>
</div>

<style>
  /* the fire is the one strong thing; the rest is type, space and thin lines (README, "What each screen gets") */
  .scene { position: relative; isolation: isolate; }
  .back { position: absolute; z-index: -1; inset: 0 0 auto; height: calc(180px * var(--lk-a) + clamp(188px, 29vh, 262px)); background: linear-gradient(var(--t-wash), var(--t-page)); }
  .back :global(.lk-scrim) { background: linear-gradient(color-mix(in srgb, var(--t-page) 88%, transparent), color-mix(in srgb, var(--t-page) 74%, transparent) 44%, color-mix(in srgb, var(--t-page) 48%, transparent) 60%, color-mix(in srgb, var(--t-page) 60%, transparent) 78%, var(--t-page)); }
  .fire { position: relative; margin-top: -40px; min-height: calc(222px * var(--lk-a) + clamp(188px, 29vh, 262px)); }
  .fire:not(:has(:global(.say))) { min-height: 0; } /* no posts, or the ring could not be fetched: no empty hole */
  .top { display: flex; align-items: center; gap: 8px; height: 48px; margin-right: -12px; }
  .top :global(.lk-brand) { flex: 0 1 auto; min-width: 32px; height: 44px; flex-wrap: wrap; overflow: hidden; } /* very large text on a small phone: the emblem stays, the letters give way to the buttons */
  .top .fill { margin-left: 4px; margin-right: 12px; }
  .top .grow { flex: 1; }
  .strip { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 80px; padding: 16px var(--lk-m); border: 0; background: transparent; text-align: left; color: var(--t-text); }
  .strip.today { background: var(--t-wash); }
  .strip + .strip { border-bottom: 1px solid var(--lk-hair); }
  .hero { width: 48px; height: 48px; flex: none; border-radius: 50%; padding: 3px; background: var(--ring); }
  .hero img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .ct { font: 500 calc(24px * var(--lk-a)) / 1.05 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .streak { display: flex; align-items: center; gap: var(--rel-2xs); flex-wrap: wrap; }
  .streak i { width: 14px; height: 7px; border-radius: 2px; }
  .mood { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 52px; font-weight: 600; font-size: calc(12.5px * var(--lk-a)); color: var(--t-text); }
  .learn .bk { width: 48px; flex: none; display: grid; place-items: center; color: var(--w-ember-text); } /* 7 Nov: no tinted blobs behind icons */
  .learn .lt { font: 500 calc(21px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .marks { display: flex; gap: var(--rel-3xs); flex: none; }
  .marks i { width: 14px; height: 5px; border-radius: 3px; }
  /* the feed as a thread list (operator, 11 Nov: "looks like Twitter/Reddit"): full-width rows, avatar column, hairlines */
  .thread { margin-top: 22px; border-top: 1px solid var(--lk-hair); }
  .post { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 0 16px; padding: 16px var(--lk-m); border-bottom: 1px solid var(--lk-hair); }
  .ring { width: 48px; height: 48px; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring .lk-av { width: 100%; height: 100%; }
  .col { min-width: 0; }
  .meta { display: flex; align-items: center; flex-wrap: wrap; column-gap: 6px; min-height: 48px; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); }
  .name { min-height: 48px; min-width: 48px; border: 0; background: transparent; padding: 0; text-align: left; overflow-wrap: anywhere; font-weight: 700; font-size: calc(15.5px * var(--lk-a)); color: var(--t-text); }
  .room { min-height: 48px; display: inline-flex; align-items: center; border: 0; background: transparent; padding: 0; font-weight: 600; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .time { white-space: nowrap; }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; }
  p.body { margin: 0; }
  .body { display: block; overflow-wrap: anywhere; width: 100%; min-height: 48px; border: 0; background: transparent; padding: 8px 0; text-align: left; font-size: calc(16.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); text-wrap: pretty; }
  .rally { margin-top: 10px; display: flex; align-items: center; gap: var(--rel-sm); flex-wrap: wrap; width: 100%; min-height: 52px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-wash); text-align: left; }
  .rally .rl { flex: 1 1 calc(160px * var(--lk-a)); min-width: 0; font: 500 calc(18px * var(--lk-a)) / 1.15 var(--lk-display); color: var(--t-text); }
  .rally .open { color: var(--t-accent); font-weight: 600; font-size: calc(13px * var(--lk-a)); }
  /* faces sit in their own space with a real gap: never over the count (the overlap the operator rejected, 11 Nov) */
  .react { flex-wrap: wrap; max-width: 100%; }
  .faces { display: inline-flex; flex: none; }
  .faces img { width: 20px; height: 20px; border-radius: 50%; box-shadow: 0 0 0 2px var(--t-surface); background: var(--t-wash); }
  .faces img + img { margin-left: -5px; }
  .rally .faces img { width: 22px; height: 22px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; column-gap: 20px; }
  .report { min-height: 48px; min-width: 48px; border: 0; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .stk { display: flex; flex-wrap: wrap; gap: var(--rel-2xs); margin: 8px 0 0; padding: 0; list-style: none; }
  .stk li { min-height: 32px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(12.5px * var(--lk-a)); }
  .stk b { font-variant-numeric: tabular-nums; }
  .again { margin: 0 auto 16px; }
  .doors { padding: 18px var(--lk-m) 0; }
  .doors .lk-chip { background: var(--t-wash); box-shadow: none; }
  .mine { color: var(--t-text); }
  .req { display: flex; align-items: center; gap: var(--rel-xs); padding: 4px 0 8px; }
  .req i { width: 8px; height: 8px; border-radius: 50%; background: var(--w-ember); }
</style>
