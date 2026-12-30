<svelte:options css="injected" />
<!-- R7: A26 Notifications in the approved look. Today's words, filters, items, Mark all read and every handler come from
     the same view model (v). Unread is a dot AND bold text, never colour alone. G116
     (docs/design/fire-2026-12-25): open rows; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  let { v } = $props();
  const current = $derived(v.notifFilters?.find((/** @type {{bg:string}} */ f) => f.bg === 'var(--t-text)'));
</script>

<div class="lk lk-open" data-screen-label="A26 Notifications" data-motion>
  <div class="lk-bar back wrap">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Notifications</div></div>
    <button class="mark" data-action="markRead" onclick={v.markRead}>Mark all read</button>
  </div>
  <div class="lk-seg filters">{#each v.notifFilters as f}<button aria-pressed={f.bg === 'var(--t-text)'} data-action="f.pick" onclick={f.pick}>{f.label}</button>{/each}</div>
  <div class="lk-scroll" tabindex="0">
    {#if v.notifs.length === 0}
      {#if current && current.label !== 'All'}
        <EmptyState icon="bell" text={C.emptyFilter.value.replace('{filter}', current.label)} action="f.pick" cta={C.emptyShowAll.value} onclick={v.notifFilters[0].pick} />
      {:else}
        <EmptyState icon="bell" text={C.notifsEmpty.value} action="goRooms" cta={C.findFireside.value} onclick={v.goRooms} />
      {/if}
    {:else}
    <div class="lk-rows list">
      {#each v.notifs as n}
        <div class="lk-row item" class:unread={n.dot !== 'transparent'}>
          <i class="dot" style:background={n.dot} aria-hidden="true"></i>
          {#if n.hasAv}<img class="lk-av" src={n.av} alt="" width="40" height="40" />{/if}
          {#if n.isSystem}<span class="sys"><Icon name="shield" size={20} /></span>{/if}
          <span class="tx">{#if n.href}<a class="t" href={n.href} data-notif-open>{n.text}</a>{:else}<span class="t">{n.text}</span>{/if}
            {#if n.id}<a class="why" href="/messages/why?n={n.id}">Why am I seeing this?</a>{/if}</span>
          <span class="lk-meta time">{n.time}</span>
        </div>
      {/each}
    </div>
    {/if}
    <p class="lk-note">Batched once a day. Twelve majita, one ping.</p>
  </div>
</div>

<style>
  /* U1: the one-word title never shrinks below its own width: "Mark all read" moves under it instead (the bar wraps) */
  .wrap :global(.lk-titles) { min-width: min-content; }
  .wrap { flex-wrap: wrap; }
  .mark { min-height: 48px; padding: 0 8px; border: 0; background: transparent; color: var(--w-ember-text); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .filters { padding: 14px var(--lk-m) 12px; }
  .filters button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; white-space: nowrap; }
  .list { border-block: 1px solid var(--lk-hair); }
  .wrap .lk-title { font-size: min(calc(40px * var(--lk-a)), 14vw); }
  .item { flex-wrap: wrap; align-items: center; padding-inline: var(--lk-m); }
  .dot { width: 8px; height: 8px; flex: none; border-radius: 50%; }
  .sys { width: 40px; height: 40px; flex: none; display: grid; place-items: center; color: var(--w-ember-text); }
  .t { font-size: calc(15px * var(--lk-a)); line-height: 1.4; }
  a.t { display: flex; align-items: center; min-height: 48px; color: inherit; }
  .why { display: inline-flex; align-items: center; min-height: 48px; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); text-decoration: underline; }
  .unread .t { font-weight: 600; }
  .item .tx { flex: 1 1 calc(130px * var(--lk-a)); } /* at large text his words go under the picture, not beside it */
  .time { white-space: nowrap; }
</style>
