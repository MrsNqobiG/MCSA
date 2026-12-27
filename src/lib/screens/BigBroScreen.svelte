<svelte:options css="injected" />
<!-- A25 My grootman. F96 (24 Dec 2026): real for a signed-in man. The screen asks the server who his grootman is
     (GET /api/cosign: the handle, the day they were paired, the goals he shares) and shows that, or says plainly that he
     has none. Operator's three terms (approved "on terms"): the grootman sees nothing clinical, never handles a crisis
     alone, and help is one press away here. Asking for one, or for another, is /grootman/ask (F149). Messaging him still needs the earned inbox (a LOCKED rule): until then the screen says so and offers no Message button.
     Signed out, the design's sample mentor still shows, under the shell's DEMO DATA label. ⟦COPY-UNREVIEWED⟧ -->
<script>
  import { onMount } from 'svelte';
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();

  /** @type {'loading' | 'demo' | 'error' | 'none' | 'has'} */
  let view = $state('loading');
  /** @type {{ handle: string, since: string, away: { backOn: string | null, untold?: true } | null, pair: string | null, plan: { at: string, mine: boolean, accepted: boolean } | null } | null} */
  let groot = $state(null);
  let shared = $state(0), signed = $state(0);
  let inboxOpen = $state(false);
  /** @type {'waiting' | 'offer' | null} */
  let asked = $state(null);
  let turn = 0;
  const day = (/** @type {string} */ iso) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });

  const at = (/** @type {string} */ iso) => new Date(iso).toLocaleString('en-ZA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });

  async function load() {
    const mine = ++turn;
    view = 'loading';
    /** @type {Response | null} */
    const r = await fetch('/api/cosign', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) }).catch(() => null);
    if (mine !== turn) return;
    const body = r?.ok ? await r.json().catch(() => null) : null;
    if (mine !== turn) return;
    // nobody is signed in: the design's sample, labelled as demo by the shell. The server says so in a plain answer, not a refusal (L769, F353)
    if (r?.status === 401 || body?.reason === 'signed_out') { view = 'demo'; return; }
    if (!body?.ok) { view = 'error'; return; }
    groot = body.grootman ?? null;
    inboxOpen = body.inboxOpen === true;
    asked = body.asked === 'offer' || body.asked === 'waiting' ? body.asked : null;
    // F154: only what HE has. A goal an earlier grootman was given is not one this man can see.
    const his = (Array.isArray(body.shares) ? body.shares : []).filter((/** @type {{ by: string | null }} */ x) => x.by !== null);
    shared = his.length;
    signed = his.filter((/** @type {{ cosignedAt: string | null }} */ x) => x.cosignedAt).length;
    view = groot ? 'has' : 'none';
  }
  onMount(load);
</script>

<div class="lk" data-screen-label="A25 My grootman" data-motion data-grootman={view}>
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll" tabindex="0">
    {#if view === 'loading'}
      <div class="me"><div class="lk-title" role="heading" aria-level="1">My grootman</div><p class="intro" role="status">Checking…</p></div>
    {:else if view === 'error'}
      <div class="me">
        <div class="lk-title" role="heading" aria-level="1">My grootman</div>
        <p class="intro" role="alert">We couldn't check right now. Nothing has changed.</p>
        <button class="lk-btn" data-action="a25.retry" onclick={load}>Try again</button>
      </div>
    {:else if view === 'none'}
      <div class="me">
        <div class="lk-title" role="heading" aria-level="1">No grootman yet</div>
        <p class="intro">A grootman is a man who has walked this road and walks beside you. He is not a counsellor.</p>
      </div>
      <div class="lk-card lk-pad last">
        <p data-asked={asked ?? 'no'}>{asked === 'offer' ? 'We may have one for you. You both have to say yes.' : asked === 'waiting' ? 'You asked, and we are looking. We tell you here when there is somebody.' : 'You can ask for one. A person on the team looks for him, never a computer.'}</p>
        <div class="btns"><a class="lk-btn sm" href="/grootman/ask" data-sveltekit-reload>{asked === 'offer' ? 'See who' : asked === 'waiting' ? 'My request' : 'Ask for a grootman'}</a><a class="lk-btn sm ghost" href="/crews" data-sveltekit-reload>My crew</a></div>
      </div>
      <p class="lk-note">Not for right now. If you are not safe, use Help.</p>
      <div class="btns centre"><button class="lk-btn sm ghost" data-action="goHelp" form="help-now" onclick={v.goHelp}>Get help now</button></div>
    {:else if view === 'has' && groot}
      <div class="me">
        <div class="lk-title" role="heading" aria-level="1">@{groot.handle}</div>
        <p class="lk-meta">Your grootman since {day(groot.since)}</p>
        <p class="intro">He has walked this road and walks beside you. He is not a counsellor.</p>
      </div>
      {#if groot.away}
        <div class="lk-card lk-pad last" data-away>
          <p><b>{groot.away.untold ? "He can't walk with you right now" : `He is on a break${groot.away.backOn ? ` until ${day(groot.away.backOn)}` : ''}`}.</b> It is not about you. What you shared stays, and your goals carry on.</p>
          <p>If you would rather walk with somebody else, you can ask.</p>
          <div class="btns"><a class="lk-btn sm" href="/grootman/ask" data-sveltekit-reload>Ask for another grootman</a><a class="lk-btn sm ghost" href="/crews" data-sveltekit-reload>My crew</a></div>
        </div>
      {/if}
      {#if groot.pair && !groot.away}
        <div class="lk-card lk-pad last" data-plan={groot.plan ? (groot.plan.accepted ? 'agreed' : groot.plan.mine ? 'waiting' : 'asked') : 'none'}>
          <span class="lk-meta">A time to talk</span>
          <p>{#if !groot.plan}Nothing planned. Either of you can suggest a time.{:else if groot.plan.accepted}<b>{at(groot.plan.at)}.</b> You both said yes.{:else if groot.plan.mine}You suggested <b>{at(groot.plan.at)}</b>. He hasn't answered yet.{:else}He suggested <b>{at(groot.plan.at)}</b>.{/if}</p>
          <div class="btns"><a class="lk-btn sm" href="/grootman/check-in/{groot.pair}" data-sveltekit-reload>{!groot.plan ? 'Plan a time' : groot.plan.accepted || groot.plan.mine ? 'See the plan' : 'Answer him'}</a></div>
        </div>
      {/if}
      <div class="lk-card lk-pad last">
        <span class="lk-meta">What he can see</span>
        <p data-shared>{shared === 0 ? 'Nothing yet. He sees a goal only when you share it.' : `${shared} ${shared === 1 ? 'goal' : 'goals'} you shared. He has co-signed ${signed}.`}</p>
        <p>Never your journal, your check-ins or your other messages.</p>
        {#if !inboxOpen}<p>You can message him once your inbox opens. That takes a little time in the Firesides.</p>{/if}
        <div class="btns">
          {#if inboxOpen}<a class="lk-btn sm" href="/messages/ask?handle={encodeURIComponent(groot.handle)}" data-sveltekit-reload>Message @{groot.handle}</a>
          {:else}<a class="lk-btn sm" href="/messages" data-sveltekit-reload data-inbox-closed>See when my inbox opens</a>{/if}
          <a class="lk-btn sm ghost" href="/cosign" data-sveltekit-reload>Goals you share</a>
        </div>
      </div>
      <p class="lk-note">He does not handle a crisis alone. If you are not safe, use Help.</p>
      {#if !groot.away}<div class="btns centre"><a class="lk-btn sm ghost" href="/grootman/ask" data-sveltekit-reload>Ask for another grootman</a></div>{/if}
      <div class="btns centre"><button class="lk-btn sm ghost" data-action="goHelp" form="help-now" onclick={v.goHelp}>Get help now</button></div>
    {:else}
    <!-- F154: said here too: the shell's label goes by what the app last heard, and his sign-in may have ended since -->
    <p class="lk-note" role="note" data-sample><b>Demo data.</b> James is not a real man. Sign in to see your own grootman.</p>
    <div class="me">
      <img class="big" src="/avatars/a9.png" alt="" width="104" height="104" />
      <div class="lk-title" role="heading" aria-level="1">James</div>
      <p class="lk-meta">Soweto · 14 years sober · father of three</p>
      <p class="intro">James has been where you are. He's not a counsellor. He's a grootman who made it through and stayed.</p>
    </div>
    <div class="lk-card lk-pad last">
      <span class="lk-meta">Last from James · Tuesday</span>
      <p class="quote">"Saw you checked in heavy on Monday. No need to explain. Thursday still good? I'll call at 7."</p>
      <div class="btns"><button class="lk-btn sm" data-action="goDmJames" onclick={v.goDmJames}>Reply</button><button class="lk-btn sm ghost">Thursday works</button></div>
    </div>
    <div class="lk-card lk-pad facts">
      <div><span class="lk-meta">Together since</span><b>June</b></div>
      <div><span class="lk-meta">Calls</span><span class="calls" aria-hidden="true">{#each v.callMarks as c}<i style:background={c.color}></i>{/each}</span></div>
    </div>
    <p class="lk-note">James is supervised by the mentor team. If it's ever not working, ask for someone else — no explanation needed.</p>
    {/if}
  </div>
</div>

<style>
  .me { display: flex; flex-direction: column; align-items: center; gap: var(--rel-xs); padding: 4px 24px 18px; text-align: center; }
  .big { width: 104px; height: 104px; border-radius: 50%; box-shadow: var(--lk-lift-hi); margin-bottom: 8px; }
  .intro { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; margin-top: 6px; text-wrap: pretty; }
  .last { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .quote { font: 500 calc(21px * var(--lk-a)) / 1.3 var(--lk-display); text-wrap: pretty; }
  .btns { display: flex; flex-wrap: wrap; gap: var(--rel-xs); margin-top: 6px; }
  .btns.centre { justify-content: center; padding: 0 24px 18px; }
  .last p { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .me .lk-title { overflow-wrap: anywhere; }
  .facts { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rel-md); margin-top: 12px; }
  .facts div { display: flex; flex-direction: column; gap: 4px; }
  .facts b { font: 500 calc(24px * var(--lk-a)) / 1 var(--lk-display); }
  .calls { display: flex; gap: 6px; margin-top: 6px; }
  .calls i { width: 12px; height: 12px; border-radius: 50%; }
</style>
