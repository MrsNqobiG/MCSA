<!-- R9: A5 Composer + routing in the approved look. Today's words, room picker, feelings, who-can-see, the rally switch
     and every handler (v). The distress routing card is crisis wording (class A): its words and handlers are unchanged,
     it stays marked data-plain (the phone's own fonts, high contrast); only its button grows to the 48px target. -->
<script>
  import { onMount } from 'svelte';
  import '$lib/look/look.css';
  let { v } = $props();
  // G25: the server's page shows this box before the app has started. On a slow connection he can already be typing: keep
  // his words (starting the app used to wipe them) and let the help card see them. Read here, before the box is redrawn.
  const early = typeof document === 'undefined' ? '' : (/** @type {HTMLTextAreaElement | null} */ (document.querySelector('[data-screen-label="A5 Composer + routing"] textarea'))?.value ?? '');
  let ready = $state(false); // G68: a room or Post tapped before the app has started was lost, so they wait
  onMount(() => { if (early && early !== v.text) v.onText({ target: { value: early } }); ready = true; });
  const on = (/** @type {{ border?: string, bg?: string }} */ x) => x.border === 'var(--t-text)' || x.bg === 'var(--t-text)';
</script>

<div class="lk" data-screen-label="A5 Composer + routing">
  <div class="bar">
    <button class="lk-btn ghost sm" data-action="back" onclick={v.back}>Cancel</button>
    <button class="lk-btn sm" disabled={!ready} data-action="share" onclick={v.share}>Post &amp; route</button>
  </div>
  <div class="lk-scroll body" tabindex="0">
    <div class="write">
      <img class="lk-av" src={v.heroAv} alt="" width="44" height="44" />
      <textarea value={v.text} oninput={v.onText} placeholder="What's on your mind, mfethu?" rows={5}></textarea>
    </div>
    {#if v.distress}
      <div data-plain="" class="heavy" data-host={v.homeCard && 'home-card'}>
        {#if v.homeCard}
          <!-- HP-14: numbers first, then a person, the Fireside, Not now. His post is not held. -->
          <div>{v.homeCard.lead}</div>
          <ul class="nums">{#each v.homeCard.lines as l (l.href)}<li><a href={l.href} rel={l.href.startsWith('https:') ? 'noopener noreferrer' : undefined}><span>{l.name}</span> <b>{l.number}</b></a></li>{/each}</ul>
        {/if}
        <div>{v.routeBody}</div>
        <div class="hb">
          <button class="talk" data-action="goCrisis" form="help-now" onclick={v.goCrisis}>Talk to someone</button>
          {#if v.homeCard}<button class="later" data-action="cardRoom" onclick={v.homeCard.openRoom}>{v.homeCard.room}</button>{/if}
          <button class="later" data-action="cardNotNow" onclick={v.cardNotNow}>Not now</button>
        </div>
        {#if v.routeNote}<div class="note">{v.routeNote}</div>{/if}
      </div>
    {/if}
    <section>
      <div class="lbl" role="heading" aria-level="1">Which room?</div>
      <div class="rooms">
        {#each v.roomPicks as r}
          <button class="pick room" disabled={!ready} aria-pressed={on(r)} data-action="r.pick" onclick={r.pick}>
            <span class="faces">{#each r.avs as a}<img src={a} alt="" width="22" height="22" />{/each}</span>
            <span class="rn">{r.name}</span>
          </button>
        {/each}
      </div>
    </section>
    <section>
      <div class="lbl">How are you feeling?</div>
      <div class="row">
        {#each v.feelings as f}
          <button class="pick feel" aria-pressed={on(f)} data-action="f.pick" onclick={f.pick}><i style:background={f.color} aria-hidden="true"></i>{f.label}</button>
        {/each}
      </div>
    </section>
    <section>
      <div class="lbl">Who can see this?</div>
      <div class="row">
        {#each v.visOpts as o}
          <button class="pick" aria-pressed={on(o)} data-action="v.pick" onclick={o.pick}>{o.label}</button>
        {/each}
      </div>
      <p class="lk-meta hint">{v.visHint}</p>
    </section>
    <button class="lk-card rallyask" role="switch" aria-checked={v.reqBorder === 'var(--t-text)'} data-action="toggleReqRally" onclick={v.toggleReqRally}>
      <span class="tx"><b>Ask for a rally on this</b><span class="lk-meta">A moderator opens words under your post. Experts and grootmen answer first; the rest is read before it lands.</span></span>
      <span class="sw" class:onsw={v.reqBorder === 'var(--t-text)'} aria-hidden="true"><i></i></span>
    </button>
    <button class="lk-card rallyask" role="switch" aria-checked={v.noReplies} data-action="toggleNoReplies" onclick={v.toggleNoReplies}>
      <span class="tx"><b>No replies on this post</b><span class="lk-meta">Majita can still back you with Respect, Solidarity and stickers. You can change this later.</span></span>
      <span class="sw" class:onsw={v.noReplies} aria-hidden="true"><i></i></span>
    </button>
    <p class="lk-note">The majita answer with Respect, Solidarity and stickers. Words open up if it's a hard one.</p>
  </div>
</div>

<style>
  .bar { display: flex; justify-content: space-between; align-items: center; gap: var(--rel-sm); padding: 52px 16px 12px; background: var(--t-surface); box-shadow: var(--lk-lift); position: relative; z-index: 1; }
  .body { display: flex; flex-direction: column; gap: 22px; padding: 18px 16px calc(40px * var(--lk-a)); }
  .write { display: flex; gap: var(--rel-sm); align-items: flex-start; }
  textarea { flex: 1; min-width: 0; min-height: calc(132px * var(--lk-a)); padding: 14px 16px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); box-shadow: inset 0 0 0 1.5px var(--lk-hair); font: inherit; font-size: calc(17px * var(--lk-a)); line-height: 1.5; resize: vertical; }
  textarea::placeholder { color: var(--t-line); }
  textarea:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .heavy { margin-left: 56px; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); box-shadow: inset 0 0 0 2px var(--t-text); display: flex; flex-direction: column; gap: 10px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .nums { list-style: none; margin: 0; padding: 0; }
  .nums a { min-height: 48px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 10px; border-top: 1px solid var(--t-text); color: inherit; text-decoration: none; }
  .hb { display: flex; flex-wrap: wrap; gap: 8px; }
  .talk { min-height: 48px; padding: 0 16px; border: 0; border-radius: 3px; background: var(--t-text); color: var(--t-surface); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .later { min-height: 48px; padding: 0 16px; border: 0; border-radius: 3px; background: transparent; color: var(--t-text); box-shadow: inset 0 0 0 1.5px var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .note { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .lbl { font: 700 calc(10.5px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.2em; text-transform: uppercase; color: var(--t-accent); margin-bottom: 10px; }
  .rooms { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .pick { min-height: 48px; padding: 0 14px; display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 3px; background: var(--t-surface); color: var(--t-text); box-shadow: var(--lk-lift); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); text-align: left; }
  .pick[aria-pressed="true"] { background: var(--t-text); color: var(--t-surface); }
  /* U1: the faces sit above the name, so the name has the chip's whole width and is never broken mid-word */
  .room { padding: 10px 12px; flex-direction: column; align-items: flex-start; justify-content: center; gap: 6px; }
  .rn { min-width: 0; overflow-wrap: break-word; line-height: 1.25; }
  .faces { display: inline-flex; flex: none; }
  .faces img { width: 22px; height: 22px; border-radius: 50%; box-shadow: 0 0 0 2px var(--t-surface); }
  .faces img + img { margin-left: -6px; }
  .feel i { width: 12px; height: 12px; border-radius: 50%; flex: none; }
  .hint { margin-top: 8px; }
  .rallyask { display: flex; align-items: center; gap: var(--rel-md); margin: 0; padding: 16px; border: 0; width: 100%; }
  .rallyask .tx { flex: 1; display: flex; flex-direction: column; gap: 4px; }
  .rallyask b { font-size: calc(15.5px * var(--lk-a)); }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.onsw { background: var(--w-ember); box-shadow: none; }
  .sw.onsw i { left: 26px; background: var(--w-on-ember); }
</style>
