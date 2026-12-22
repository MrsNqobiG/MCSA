<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import { mockAdapter } from '$adapters/index';
  import { copy } from '$lib/i18n/en';
  import type { GrowthData } from '$contracts/app';
  let data: GrowthData | null = null;
  let status = 'loading';
  let toast = '';
  onMount(async () => { const result = await mockAdapter.getGrowth(); if (result.ok) { data = result.data; status = 'success'; } else status = 'error'; });
  function savePrompt(title: string) { toast = `Saved your reflection on ${title.toLowerCase()} — on this phone, not sent yet.`; window.setTimeout(() => (toast = ''), 2600); }
</script>

<AppShell active="grow">
  <section class="hero">
    <span class="eyebrow upper">04 · BETTER MAN</span>
    <h1 class="display">Grow in your own direction.</h1>
    <p>Big goals, small steps. Learn at your own pace and celebrate the wins that matter to you, not the ones the timeline tells you to chase.</p>
    <div class="hero-actions"><a class="btn btn-primary" href="#growth">Choose a door <span aria-hidden="true">↘</span></a><span class="demo-badge">{copy.demo}</span></div>
  </section>

  {#if status === 'loading'}
    <div class="empty-state">Finding your next small step...</div>
  {:else if status === 'error'}
    <div class="empty-state">Growth is still here when the signal comes back.</div>
  {:else if data}
    <section id="growth" aria-labelledby="growth-title">
      <div class="section-intro"><div><span class="eyebrow upper">YOUR WAY INTO IT</span><h2 id="growth-title" class="display">Pick a door.</h2></div><span class="muted">{data.completedCount} of 4 explored</span></div>
      <div class="card-grid">
        {#each data.items as item, i}
          <article class="card card-pad">
            <div class="card-meta"><span class="upper">0{i + 1} · {item.title}</span><span class="muted">{item.progress}%</span></div>
            <h3 class="card-title" style="margin-top: 0.85rem">{item.description}</h3>
            <p class="card-copy">{item.prompt}</p>
            <div class="progress" aria-label={`${item.progress}% explored`}><span style={`width: ${item.progress}%`}></span></div>
            <button type="button" class="btn btn-secondary" style="margin-top: 1rem" on:click={() => savePrompt(item.title)}>Take this home <span aria-hidden="true">↗</span></button>
          </article>
        {/each}
      </div>
    </section>
  {/if}
</AppShell>

{#if toast}<div class="toast" role="status">{toast}</div>{/if}
