<!-- Batch 05 · MJ-04 Fireside rules and pins [D].
     Built with LookPage + Icon; HelpLink first and outside LookPage.
     Shows room holder, rules (house rules fallback [P]), pinned posts & resources (moderator/verified expert only),
     and "Got it" on first join (?first=1) [P]. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';

  const copy = FIRESIDES_CHALLENGES_CONFIG.mj04;
  const roomName = $derived((page.url.searchParams.get('room') ?? 'Fatherhood').trim().slice(0, 48) || 'Fatherhood');
  const holder = $derived((page.url.searchParams.get('holder') ?? 'Mod_demo').trim().slice(0, 40) || 'Mod_demo');
  const firstJoin = $derived(page.url.searchParams.get('first') === '1');
  const noCustomRules = $derived(page.url.searchParams.get('custom') === '0');
  const isOffline = $derived(
    page.url.searchParams.get('offline') === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );

  const customRules = [
    'Keep children’s names and schools out of your posts.',
    'Share what worked for you instead of telling another dad what he must do.'
  ];
  const demoPins = [
    { id: 'pin-1', title: 'Weekly Thursday fatherhood check-in thread', by: 'Moderator', href: '/?screen=room' },
    { id: 'pin-2', title: 'Free South African services directory', by: 'Verified expert', href: '/directory' }
  ];
</script>

<svelte:head><title>{roomName} · {copy.title}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="rules" data-screen-code="MJ-04">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{roomName}</h1>
    <p class="lede">{copy.heldByLabel}: <strong>{holder}</strong></p>

    {#if isOffline}
      <p class="notice" role="status">{copy.offlineNote}</p>
    {/if}

    <section class="panel" aria-labelledby="mj04-rules-h">
      <h2 id="mj04-rules-h">{noCustomRules ? copy.houseRulesHeading : copy.roomRulesHeading}</h2>
      {#if noCustomRules}
        <p class="meta">{copy.noCustomRulesNote}</p>
        <ol class="rule-list">
          {#each copy.houseRules as r (r)}
            <li>{r}</li>
          {/each}
        </ol>
      {:else}
        <ol class="rule-list">
          {#each [...customRules, ...copy.houseRules] as r (r)}
            <li>{r}</li>
          {/each}
        </ol>
      {/if}
    </section>

    <section class="panel" aria-labelledby="mj04-pins-h">
      <h2 id="mj04-pins-h">{copy.pinsHeading}</h2>
      <p class="meta">{copy.pinsAuthorityNote}</p>
      {#if demoPins.length === 0}
        <p class="meta">{copy.noPinsNote}</p>
      {:else}
        <ul class="pins">
          {#each demoPins as pin (pin.id)}
            <li>
              <a class="pin-row" href={pin.href}>
                <span class="ptxt">
                  <strong>{pin.title}</strong>
                  <small>Pinned by {pin.by}</small>
                </span>
                <Icon name="arrow-right" size={16}/>
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    {#if firstJoin}
      <a class="lk-btn wide" href="/?screen=room" data-action="mj04.gotIt">{copy.gotItLabel}</a>
    {:else}
      <p class="small"><a href="/?screen=room">Back to {roomName}</a></p>
    {/if}
  </main>
</LookPage>

<style>
  .rules { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel h2 { margin: 0; font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); }
  .rule-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .pins { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  :global(.lk-page) a.pin-row { min-height: 52px; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); text-decoration: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .ptxt { display: flex; flex-direction: column; gap: 2px; }
  .ptxt strong { font-size: calc(14.5px * var(--lk-a)); }
  .ptxt small { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
