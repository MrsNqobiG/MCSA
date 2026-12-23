<svelte:options css="injected" />
<!-- U6b: D1 Room health in the approved look. Today's words and data (v.healthRooms: name, moderators, state, the
     14 bars, three figures) and the closing line. Only the look is new. State is a word, never the bar colour alone. -->
<script>
  import '$lib/look/look.css';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="D1 Room health">
  <div class="lk-bar"><div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Room health</div><p class="lk-sub">Signals about the room, never about one man.</p></div></div>
  <div class="lk-scroll list" tabindex="0">
    <!-- U10: for staff the rooms are the server's (counts per room only); the state of the load is said in words -->
    {#if v.staff?.state === 'ok' && v.staff.mfaEnrolled === false}
      <a class="mfa" href="/mfa/enrol" data-sveltekit-reload>Turn on your second factor to see room health</a>
    {:else if v.staff?.state === 'loading' && v.healthRooms.length === 0}
      <p class="said" role="status" data-state="loading">Checking the rooms…</p>
    {:else if v.staff?.state === 'error'}
      <p class="said" role="alert" data-state="error">Couldn't load room health. <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Try again</button></p>
    {:else if v.healthNote}
      <p class="said" role="status" data-state="note">{v.healthNote}</p>
    {:else if v.staff?.state === 'ok'}
      <p class="said" role="status">As of {new Date(v.staff.at).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })} · <button class="refresh" data-action="staffRefresh" onclick={v.staffRefresh}>Refresh</button></p>
    {/if}
    {#each v.healthRooms as hr}
      <article class="lk-card lk-pad room">
        <div class="top"><b>{hr.name}</b>{#if hr.mods}<span class="lk-meta">{hr.mods}</span>{/if}<span class="state" class:flag={hr.state === 'Needs a visit'}>{hr.state}</span></div>
        {#if hr.bars.length}<div class="bars" aria-hidden="true">{#each hr.bars as b}<i style:height={b.h} style:background={b.c}></i>{/each}</div>{/if}
        <div class="figs lk-meta"><span>{hr.a}</span><span>{hr.b}</span><span class="last">{hr.c}</span></div>
      </article>
    {/each}
    <p class="lk-note">A room going quiet matters more than a room going loud. Quiet rooms get a mentor visit, not a warning.</p>
  </div>
</div>

<style>
  .list { padding-top: 12px; }
  .room { display: flex; flex-direction: column; gap: var(--rel-sm); }
  .top { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--rel-xs) var(--rel-sm); }
  .top b { font-size: calc(16px * var(--lk-a)); }
  .state { margin-left: auto; font: 700 calc(11px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); }
  .state.flag { color: var(--w-ember-text); }
  .bars { display: flex; align-items: flex-end; gap: 3px; height: 40px; }
  .bars i { flex: 1; border-radius: 2px; }
  .figs { display: flex; flex-wrap: wrap; gap: var(--rel-xs) var(--rel-md); }
  .last { margin-left: auto; }
  .said { margin: 0 16px 12px; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.5; }
  .refresh { min-height: 48px; padding: 0 8px; border: 0; background: transparent; color: var(--w-ember-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); text-decoration: underline; text-underline-offset: 3px; }
  .mfa { display: flex; align-items: center; min-height: 48px; margin: 0 16px 12px; color: var(--w-ember-text); font-weight: 600; font-size: calc(14.5px * var(--lk-a)); }
</style>
