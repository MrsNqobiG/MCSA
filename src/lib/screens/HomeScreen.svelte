<!-- R6: A4 Majita (home feed) in the approved look (docs/design/website-pass-2026-11-11). Every word, control, handler
     and the order of things are today's, read from the same view model (v) the generated screen used; only the look is
     new. data-action names are unchanged, so the wiring and the tests that drive it still hold. -->
<script>
  import { COVER_NOTE } from '$lib/cover-note';
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  import Face from '$lib/look/Face.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import Brand from '$lib/look/Brand.svelte';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
  const Today = () => import('$lib/look/TodayCard.svelte');
  const After = () => import('$lib/look/AfterCheckin.svelte');
</script>

<div class="lk" data-screen-label="A4 Home feed" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="top">
      <Brand size={32} />
      <span class="grow"></span>
      <button class="lk-ibtn" data-action="goSearch" onclick={v.goSearch} aria-label={v.a11y.search}><Icon name="search" /></button>
      <button class="lk-ibtn" data-action="goNotifs" onclick={v.goNotifs} aria-label={v.a11y.notifications}><Icon name="bell" /></button>
      <button class="lk-ibtn fill" data-action="goComposer" onclick={v.goComposer} aria-label="+"><Icon name="plus" /></button>
    </div>
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Majita</div><p class="lk-hand">{v.homeSub}</p></div>

    {#if v.his}{#await Today() then T}<T.default />{:catch}<p class="lk-note">We could not get what is waiting for you. Check your signal.</p>{/await}{/if}
    <button class="lk-card today" class:lk-dark-zone={photos()} data-action="openCheckin" onclick={v.openCheckin}>
      <Photo slot="today" w={720} h={420} eager />
      <span class="lk-on-photo row">
        <span class="hero" style:--ring={v.mood.color}><img src={v.heroAv} alt="" width="52" height="52" /></span>
        <span class="words">
          <span class="ct">{v.checkinTitle}</span>
          <span class="streak">
            {#each v.streakMarks as s}<i style:background={s.color}></i>{/each}
            <span class="lk-meta">{v.streakLabel}</span>
          </span>
        </span>
        {#if v.mood.label}<span class="mood"><Face id={v.mood.id} color={v.mood.color} />{v.mood.label}</span>{/if}
      </span>
    </button>
    {#if v.after}{#await After() then A}<A.default fresh={v.fresh} pros={v.goExperts} rooms={v.goRooms} write={v.goComposer} newDay={v.newDay} />{:catch}{/await}{/if}

    <button class="lk-card learn" data-action="goLearn" onclick={v.goLearn}>
      <span class="bk"><Icon name="book" /></span>
      <span class="words"><span class="lk-meta">Learn · 3 minutes</span><span class="lt">{v.learnNext.title}</span></span>
      <span class="marks" aria-hidden="true">{#each v.learnNext.marks as lm}<i style:background={lm}></i>{/each}</span>
    </button>
    <nav class="lk-chips doors" aria-label="More in Majita"><a class="lk-chip" href="/majita/week">Your week</a><a class="lk-chip" href="/wins">Wins wall</a><a class="lk-chip" href="/pass-it-down">Pass it down</a><a class="lk-chip" href="/majita/new-brothers">New majita</a><a class="lk-chip" href="/crews">Crews</a><a class="lk-chip" href="/challenges">Challenges</a></nav>

    {#if v.feed === 'kept'}<p class="lk-note" role="status">We could not get new posts. These are the ones this phone last saw, {v.keptWhen}.</p>{/if}
    <div class="thread" role="list">
    {#each v.posts as p}
      <div class="post" role="listitem" tabindex="-1">
        <span class="ring" style:--ring={p.mood}><img class="lk-av" src={p.av} alt="" width="40" height="40" /></span>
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
          {#if p.covered}<p class="lk-note" data-covered="true">{COVER_NOTE.short} <button class="report" data-action="p.open" onclick={p.open}>{COVER_NOTE.why}</button></p>{/if}
          {#if p.rally && !p.kept}
            <button class="rally" data-action="p.open" onclick={p.open}>
              <span class="faces">{#each p.rallyAvs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
              <span class="rl">{p.rallyLabel}</span><span class="open">Words open here ›</span>
            </button>
          {/if}
          {#if p.kept}<!-- nothing to press: it could not be saved -->{:else if p.pending}<p class="lk-meta">{p.says ? p.says : p.savedAs ? 'Posted.' : p.again ? 'Not posted.' : 'Sending…'}</p>{#if p.takeBack}<button class="report" data-action="takeBack" onclick={p.takeBack}>Take it back</button>{/if}{#if p.again}<button class="report" data-action="again" onclick={p.again}>Try again</button><button class="report" data-action="drop" onclick={p.drop}>Remove</button>{/if}{:else}<div class="acts">
            <button class="react" class:on={p.respectBorder === 'var(--t-text)'} aria-pressed={p.respectBorder === 'var(--t-text)'} data-action="p.respect" onclick={p.respect}>
              <span class="rw">Respect</span>{#if p.respectN !== null}<span class="n">{p.respectN}</span>{/if}
              {#if p.respectAvs.length}<span class="faces">{#each p.respectAvs as a}<img src={a} alt="" width="20" height="20" />{/each}</span>{/if}
            </button>
            <button class="react" class:on={p.solBorder === 'var(--t-text)'} aria-pressed={p.solBorder === 'var(--t-text)'} data-action="p.solidarity" onclick={p.solidarity}>
              <span class="rw">Solidarity</span>{#if p.solN !== null}<span class="n">{p.solN}</span>{/if}
              {#if p.solAvs.length}<span class="faces">{#each p.solAvs as a}<img src={a} alt="" width="20" height="20" />{/each}</span>{/if}
            </button>
            {#if p.save}<button class="react save" class:on={p.saved} aria-pressed={!!p.saved} data-action="p.save" onclick={p.save}><Icon name="bookmark" size={17} /><span class="rw">{C.saveLabel.value}</span></button>{/if}
            <button class="report" data-action="p.report" onclick={p.report}><Icon name="flag" size={17} />Report</button>
          </div>
          {#if p.stickers?.length}
            <!-- session C (L625): sticker counts per category on real posts; a word and a number, never an icon alone -->
            <ul class="stk" aria-label="Stickers on this post">{#each p.stickers as st}<li>{st.label}{#if st.n !== null}{' '}<b>{st.n}</b>{/if}</li>{/each}</ul>
          {/if}
          <div class="tray">
            <button class="more" data-action="p.sticker" onclick={p.sticker}>Sticker</button>
          </div>
          {/if}
          {#if p.canRequest && !p.kept}
            <button class="ask" class:mine={p.reqBorder === 'var(--t-text)'} data-action="p.requestRally" onclick={p.requestRally}><Icon name="users" size={17} />{p.reqLabel}</button>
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
    {:else if v.feed === 'ready' && !v.posts.length}<EmptyState icon="users" text="No posts yet. Find your Fireside, or write the first one." action="findRooms" cta="Find your Fireside" onclick={v.findRooms} />{/if}
    <p class="lk-note">Your rooms first, newest first. Nothing here is ranked.</p>
  </div>
</div>

<style>
  .top { display: flex; align-items: center; gap: var(--rel-xs); padding: 48px 16px 0 18px; }
  .top .grow { flex: 1; }
  .head { padding: 14px 20px 16px; }
  .head .lk-hand { margin-top: 4px; }
  /* the same height whether or not the photograph appears, so the feed never jumps after load (review) */
  .today { display: flex; align-items: flex-end; min-height: 172px; width: calc(100% - 32px); padding: 16px 18px; overflow: hidden; background-image: var(--lk-wash); border: 0; }
  .today.lk-dark-zone { background-image: none; box-shadow: var(--lk-lift-hi); }
  .today .row { display: flex; align-items: center; gap: var(--rel-md); width: 100%; }
  .hero { width: 56px; height: 56px; flex: none; border-radius: 50%; padding: 3px; background: var(--ring); }
  .hero img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .ct { font: 500 calc(24px * var(--lk-a)) / 1.05 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .streak { display: flex; align-items: center; gap: var(--rel-2xs); flex-wrap: wrap; }
  .streak i { width: 14px; height: 7px; border-radius: 2px; }
  .mood { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 52px; font-weight: 600; font-size: calc(12.5px * var(--lk-a)); color: var(--t-text); }
  .learn { display: flex; align-items: center; gap: var(--rel-md); width: calc(100% - 32px); min-height: 72px; padding: 14px 18px; border: 0; }
  .learn .bk { width: 28px; flex: none; display: grid; place-items: center; color: var(--w-ember-text); } /* 7 Nov: no tinted blobs behind icons */
  .learn .lt { font: 500 calc(21px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .marks { display: flex; gap: var(--rel-3xs); flex: none; }
  .marks i { width: 14px; height: 5px; border-radius: 3px; }
  /* the feed as a thread list (operator, 11 Nov: "looks like Twitter/Reddit"): full-width rows, avatar column, hairlines */
  .thread { margin-top: 18px; border-top: 1px solid var(--lk-hair); background: var(--t-surface); }
  .post { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 0 var(--rel-sm); padding: 14px 16px 6px; border-bottom: 1px solid var(--lk-hair); }
  .ring { width: 44px; height: 44px; border-radius: 50%; padding: 2px; background: var(--ring); margin-top: 4px; }
  .ring .lk-av { width: 100%; height: 100%; }
  .col { min-width: 0; }
  .meta { display: flex; align-items: center; flex-wrap: wrap; column-gap: 6px; min-height: 48px; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); }
  .name { min-height: 48px; min-width: 24px; border: 0; background: transparent; padding: 0; font-weight: 700; font-size: calc(15.5px * var(--lk-a)); color: var(--t-text); }
  .room { min-height: 48px; display: inline-flex; align-items: center; border: 0; background: transparent; padding: 0; font-weight: 600; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .time { white-space: nowrap; }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; }
  p.body { margin: 0; }
  .body { display: block; width: 100%; border: 0; background: transparent; padding: 0 0 4px; text-align: left; font-size: calc(16.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); text-wrap: pretty; }
  .rally { margin-top: 10px; display: flex; align-items: center; gap: var(--rel-sm); flex-wrap: wrap; width: 100%; min-height: 52px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-wash); text-align: left; }
  .rally .rl { flex: 1 1 calc(160px * var(--lk-a)); min-width: 0; font: 500 calc(18px * var(--lk-a)) / 1.15 var(--lk-display); color: var(--t-text); }
  .rally .open { color: var(--t-accent); font-weight: 600; font-size: calc(13px * var(--lk-a)); }
  /* faces sit in their own space with a real gap: never over the count (the overlap the operator rejected, 11 Nov) */
  .faces { display: inline-flex; flex: none; }
  .faces img { width: 20px; height: 20px; border-radius: 50%; box-shadow: 0 0 0 2px var(--t-surface); background: var(--t-wash); }
  .faces img + img { margin-left: -5px; }
  .rally .faces img { width: 22px; height: 22px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rel-xs); margin-top: 8px; }
  .react { min-height: 48px; display: inline-flex; align-items: center; gap: 8px; padding: 0 12px; border: 0; border-radius: 3px; background: var(--t-wash); color: var(--t-text); }
  .react .rw { font-weight: 700; font-size: calc(13.5px * var(--lk-a)); }
  .react .n { font-weight: 600; font-size: calc(13.5px * var(--lk-a)); font-variant-numeric: tabular-nums; }
  .react .faces { margin-left: 2px; }
  .react.on { background: var(--w-ember); color: var(--w-on-ember); }
  .react.on .faces img { box-shadow: 0 0 0 2px var(--w-ember); }
  .report { margin-left: auto; min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0 6px; border: 0; border-radius: 3px; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .stk { display: flex; flex-wrap: wrap; gap: var(--rel-2xs); margin: 8px 0 0; padding: 0; list-style: none; }
  .stk li { min-height: 32px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(12.5px * var(--lk-a)); }
  .stk b { font-variant-numeric: tabular-nums; }
  .again { margin: 0 auto 16px; }
  .tray { display: flex; align-items: center; gap: var(--rel-3xs); margin-top: 2px; }
  .doors { margin-top: 12px; }
  .more { min-height: 48px; padding: 0 6px; border: 0; background: transparent; color: var(--t-accent); font-weight: 700; font-size: calc(13.5px * var(--lk-a)); }
  .ask { display: inline-flex; align-items: center; gap: var(--rel-xs); min-height: 48px; padding: 0; border: 0; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .ask.mine { color: var(--t-text); }
  .req { display: flex; align-items: center; gap: var(--rel-xs); padding: 4px 0 8px; }
  .req i { width: 8px; height: 8px; border-radius: 50%; background: var(--w-ember); }
</style>
