<!-- Batch 08 · MS-18 Staff notices [D] (reviewed 19 Dec 2026). Read-only MCSA notices (removal/timeout decisions,
     appeal outcomes, rule changes). DEMO ONLY: there is no notice store on the server yet, so the list is synthetic
     copy from config/messages-safety.v0.json behind a visible demo label; ?empty=1 shows the empty state.
     Removed from Gemini's version: an "offline — showing cached notices" line (nothing is cached). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';

  const copy = MESSAGES_NOTICES.ms18;
  const emptyPreview = $derived(page.url.searchParams.get('empty') === '1');
  const notices = $derived(emptyPreview ? [] : copy.demoNotices);
  const emptyProps = { icon: 'bell', text: copy.emptyText };
  const arrowProps = { name: 'arrow-right', size: 16 };
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="staff-notices" data-screen-code="MS-18">
    <p class="lk-label demo-chip" role="note">DEMO DATA — not real notices</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if notices.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
      </section>
    {:else}
      <ul class="list" aria-label="Read-only notices from MCSA">
        {#each notices as item (item.id)}
          <li class="panel highlight">
            <p class="meta">{item.at} · Read-only</p>
            <h2 class="ntitle">{item.title}</h2>
            <p class="body">{item.summary}</p>
            {#if 'href' in item && item.href}
              <a class="row-link" href={item.href}>
                <span>Open details</span> <Icon {...arrowProps}/>
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    <p class="small"><a href="/?screen=dms">Back to Inbox</a></p>
  </main>
</LookPage>

<style>
  .staff-notices { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .ntitle { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 700; }
  .row-link { min-height: 48px; display: inline-flex; align-items: center; gap: 6px; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
</style>
