<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N121 Community partners directory (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). Demo partners only,
     labelled: no real partner list, vetting or partner data exists yet. Never on the crisis path; A to Z, never by
     payment; every entry says "Not a health professional". Filters are on-page pickers (no form send). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { Picker } from '$lib/look/kit/index.js';
  import { DEMO_PARTNERS, PARTNERS_CONFIG, categoryLabel, filterCommunityPartners } from '$lib/partners.js';

  const copy = PARTNERS_CONFIG.copy;
  let category = $state('');
  let province = $state('');
  let language = $state('');
  const result = $derived(filterCommunityPartners(DEMO_PARTNERS, { category, province, language }));
  const provinceItems = $derived(result.provinces.map((p) => ({ value: p, label: p })));
  const languageItems = $derived(result.languages.map((l) => ({ value: l, label: l })));

  function clearFilters() {
    category = '';
    province = '';
    language = '';
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="N121">
    <p class="lk-label demo-chip" role="note">Demo data</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <p class="note" role="note">{copy.demoNote}</p>

    <section class="panel" aria-label="Filter community partners">
      <Picker bind:value={category} items={PARTNERS_CONFIG.categories} label="Kind of partner" name="category" placeholder="All kinds" />
      <Picker bind:value={province} items={provinceItems} label="Province" name="province" placeholder="All provinces" />
      <Picker bind:value={language} items={languageItems} label="Language" name="language" placeholder="All languages" />
      {#if result.hasFilters}
        <button type="button" class="ghost" onclick={clearFilters}>{copy.clearFiltersLabel}</button>
      {/if}
    </section>

    {#if result.partners.length === 0}
      <EmptyState icon="handshake" text={copy.emptyFilterText} />
    {:else}
      <ul class="list">
        {#each result.partners as p (p.id)}
          <li>
            <a class="card-link" href="/partners/{p.id}">
              <span class="name">{p.name}</span>
              <span class="not-pro">{p.notHealthProfessionalLabel}</span>
              <span>{p.offer}</span>
              <span class="small">{categoryLabel(p.category)} · {p.cost} · {p.province} · {p.languages.join(', ')}</span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}

    <section class="panel" aria-labelledby="pro-h">
      <h2 id="pro-h">{copy.needProHeading}</h2>
      <p class="small">{copy.needProLead}</p>
      <a class="primary" href="/?screen=experts">{copy.findProLabel}</a>
      <a class="ghost" href="/ask-expert">{copy.askExpertLabel}</a>
    </section>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .note { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel h2 { margin: 0; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  :global(.lk-page) a.card-link { min-height: 48px; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); color: var(--t-text); text-decoration: none; display: flex; flex-direction: column; gap: 6px; }
  .name { font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); }
  .not-pro { align-self: flex-start; padding: 2px 8px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 700; font-size: calc(12.5px * var(--lk-a)); }
</style>
