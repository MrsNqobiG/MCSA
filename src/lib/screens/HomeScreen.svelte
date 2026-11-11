<!-- R6: A4 Majita (home feed) in the approved look (docs/design/website-pass-2026-11-11). Every word, control, handler
     and the order of things are today's, read from the same view model (v) the generated screen used; only the look is
     new. data-action names are unchanged, so the wiring and the tests that drive it still hold. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import Face from '$lib/look/Face.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A4 Home feed">
  <div class="lk-scroll" tabindex="0">
    <div class="lk-bar">
      <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Majita</div></div>
      <button class="lk-ibtn" data-action="goSearch" onclick={v.goSearch} aria-label={v.a11y.search}><Icon name="search" /></button>
      <button class="lk-ibtn" data-action="goNotifs" onclick={v.goNotifs} aria-label={v.a11y.notifications}><Icon name="bell" /></button>
      <button class="lk-ibtn fill" data-action="goComposer" onclick={v.goComposer} aria-label="+"><Icon name="plus" /></button>
    </div>
    <p class="lk-hand home-sub">{v.homeSub}</p>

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
        <span class="mood"><Face id={v.mood.id} color={v.mood.color} />{v.mood.label}</span>
      </span>
    </button>

    <button class="lk-card learn" data-action="goLearn" onclick={v.goLearn}>
      <span class="bk"><Icon name="book" /></span>
      <span class="words"><span class="lk-meta">Learn · 3 minutes</span><span class="lt">{v.learnNext.title}</span></span>
      <span class="marks" aria-hidden="true">{#each v.learnNext.marks as lm}<i style:background={lm}></i>{/each}</span>
    </button>

    {#each v.posts as p}
      <article class="lk-card post">
        <div class="who">
          <span class="ring" style:--ring={p.mood}><img class="lk-av" src={p.av} alt="" width="42" height="42" /></span>
          <div class="names">
            <div class="nm"><button class="name" data-action="p.openMember" onclick={p.openMember}>{p.name}</button>
              {#if p.expert}<span class="verified">Verified</span>{/if}</div>
            <div class="lk-meta"><button class="room" data-action="p.openRoom" onclick={p.openRoom}>{p.room}</button> · {p.time}</div>
          </div>
        </div>
        <button class="body" data-action="p.open" onclick={p.open}>{p.text}</button>
        {#if p.rally}
          <button class="rally" data-action="p.open" onclick={p.open}>
            <span class="lk-stack">{#each p.rallyAvs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
            <span class="rl">{p.rallyLabel}</span><span class="open">Words open here ›</span>
          </button>
        {/if}
        <div class="reacts">
          <button class="react" class:on={p.respectBorder === 'var(--t-text)'} aria-pressed={p.respectBorder === 'var(--t-text)'} data-action="p.respect" onclick={p.respect}>
            <span class="rw">Respect</span>
            <span class="lk-stack">{#each p.respectAvs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
            <span class="n">{p.respectN}</span>
          </button>
          <button class="react" class:on={p.solBorder === 'var(--t-text)'} aria-pressed={p.solBorder === 'var(--t-text)'} data-action="p.solidarity" onclick={p.solidarity}>
            <span class="rw">Solidarity</span>
            <span class="lk-stack">{#each p.solAvs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
            <span class="n">{p.solN}</span>
          </button>
          <button class="report" data-action="p.report" onclick={p.report}><Icon name="flag" size={18} />Report</button>
        </div>
        {#if p.stickers?.length}
          <!-- session C (L625): sticker counts per category on real posts; a word and a number, never an icon alone -->
          <ul class="stk" aria-label="Stickers on this post">{#each p.stickers as st}<li>{st.label} <b>{st.n}</b></li>{/each}</ul>
        {/if}
        <div class="tray">
          <div class="emo">{#each v.emojis as e}<button>{e}</button>{/each}</div>
          <button class="more" data-action="p.sticker" onclick={p.sticker}>Sticker</button>
        </div>
        {#if p.canRequest}
          <button class="ask" class:mine={p.reqBorder === 'var(--t-text)'} data-action="p.requestRally" onclick={p.requestRally}><Icon name="users" size={18} />{p.reqLabel}</button>
        {/if}
        {#if p.showReq}<div class="req lk-meta"><i></i>{p.reqStatus}</div>{/if}
      </article>
    {/each}
    <p class="lk-note">Your rooms first, newest first. Nothing here is ranked.</p>
  </div>
</div>

<style>
  .home-sub { padding: 4px 20px 14px; }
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
  .post { padding: 18px 18px 10px; margin-top: 12px; }
  .who { display: flex; align-items: center; gap: var(--rel-sm); }
  .ring { width: 46px; height: 46px; flex: none; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring .lk-av { width: 100%; height: 100%; }
  .names { flex: 1; min-width: 0; }
  .nm { display: flex; align-items: center; gap: var(--rel-xs); flex-wrap: wrap; }
  .name { min-height: 48px; min-width: 24px; border: 0; background: transparent; padding: 0; font-weight: 600; font-size: calc(15.5px * var(--lk-a)); color: var(--t-text); }
  .room { min-height: 44px; display: inline-flex; align-items: center; border: 0; background: transparent; padding: 0; font-weight: 600; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; }
  .body { display: block; width: 100%; border: 0; background: transparent; padding: 12px 0 0; text-align: left; font-size: calc(16.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); text-wrap: pretty; }
  .rally { margin-top: 12px; display: flex; align-items: center; gap: var(--rel-sm); flex-wrap: wrap; width: 100%; min-height: 52px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-wash); text-align: left; }
  .rally .rl { flex: 1 1 calc(160px * var(--lk-a)); min-width: 0; font: 500 calc(18px * var(--lk-a)) / 1.15 var(--lk-display); color: var(--t-text); }
  .rally .open { color: var(--t-accent); font-weight: 600; font-size: calc(13px * var(--lk-a)); }
  .reacts { display: flex; flex-wrap: wrap; gap: var(--rel-xs); margin-top: 14px; }
  /* wrap rather than squeeze: the count and the faces are never pushed out of sight (7 Nov: never cut off) */
  .react { flex: 1 1 calc(150px * var(--lk-a)); min-width: 0; min-height: 48px; display: flex; align-items: center; gap: var(--rel-xs); padding: 0 10px 0 12px; border: 0; border-radius: 3px; background: var(--t-wash); color: var(--t-text); }
  .react .rw { font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .react .lk-stack { margin-left: auto; flex: none; }
  .react .n { flex: none; }
  .react .n { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); font-variant-numeric: tabular-nums; }
  .react.on { background: var(--w-ember); color: var(--w-on-ember); }
  .react.on .n { color: var(--w-on-ember); }
  .report { margin-left: auto; min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0 10px; border: 0; border-radius: 3px; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .stk { display: flex; flex-wrap: wrap; gap: var(--rel-2xs); margin: 10px 0 0; padding: 0; list-style: none; }
  .stk li { min-height: 32px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(12.5px * var(--lk-a)); }
  .stk b { font-variant-numeric: tabular-nums; }
  .tray { display: flex; align-items: center; gap: var(--rel-3xs); margin-top: 8px; padding-top: 6px; border-top: 1px solid var(--t-wash); }
  .emo { display: flex; flex-wrap: wrap; flex: 1; min-width: 0; }
  .emo button { width: 48px; height: 48px; flex-shrink: 0; display: grid; place-items: center; border: 0; border-radius: 50%; background: transparent; padding: 0; font-size: calc(19px * var(--lk-a)); }
  .more { min-height: 48px; padding: 0 10px; border: 0; background: transparent; color: var(--w-ember-text); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .ask { display: inline-flex; align-items: center; gap: var(--rel-xs); min-height: 48px; padding: 0; border: 0; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .ask.mine { color: var(--t-text); }
  .req { display: flex; align-items: center; gap: var(--rel-xs); padding: 4px 0 6px; }
  .req i { width: 8px; height: 8px; border-radius: 50%; background: var(--w-ember); }
</style>
