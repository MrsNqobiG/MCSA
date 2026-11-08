<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import MemberCard from '$components/MemberCard.svelte';
  import { mockAdapter } from '$adapters/index';
  import { copy } from '$lib/i18n/en';
  import type { BrotherhoodData } from '$contracts/app';
  let data: BrotherhoodData | null = null;
  let status = 'loading';
  onMount(async () => {
    const result = await mockAdapter.getBrotherhood();
    if (result.ok) { data = result.data; status = 'success'; } else status = 'error';
  });
</script>

<AppShell active="majita">
  <section class="hero">
    <span class="eyebrow upper">03 · MAJITA</span>
    <h1 class="display">Back-up that feels like back-up.</h1>
    <p>Find the guys you can be yourself with. Shared interests, honest talk, plans that actually leave the group chat.</p>
    <div class="hero-actions"><a class="btn btn-primary" href="#circles">Find a circle <span aria-hidden="true">↘</span></a><span class="demo-badge">{copy.demo}</span></div>
  </section>

  {#if status === 'loading'}
    <div class="empty-state">Making room in the circle...</div>
  {:else if status === 'error'}
    <div class="empty-state"><h2 class="display">The circle is quiet right now.</h2><p>Nothing was sent. Try again when you have signal.</p></div>
  {:else if data}
    <section id="circles" aria-labelledby="circles-title">
      <div class="section-intro"><div><span class="eyebrow upper">YOUR DOORS IN</span><h2 id="circles-title" class="display">Pick a room.</h2></div><span class="muted">3 circles · synthetic</span></div>
      <div class="card-grid three">
        {#each data.circles as circle, i}
          <article class="card card-pad">
            <div class="card-meta"><span class="upper">0{i + 1}</span><span class="muted">{circle.members} men</span></div>
            <h3 class="card-title" style="margin-top: 1rem">{circle.name}</h3>
            <p class="card-copy">{circle.detail}</p>
            <button class="btn btn-secondary" type="button" style="margin-top: 1rem">Step inside <span aria-hidden="true">↗</span></button>
          </article>
        {/each}
      </div>
    </section>

    <section style="margin-top: 3.4rem" aria-labelledby="feed-title">
      <div class="section-intro"><div><span class="eyebrow upper">ON THE FIRE</span><h2 id="feed-title" class="display">A real conversation.</h2></div><span class="demo-badge">{copy.demo}</span></div>
      <div class="card-grid">
        {#each data.posts as post}
          <article class="card card-pad">
            <div class="card-meta"><span class="upper">{post.topic}</span><span>{post.timeLabel}</span></div>
            <div style="margin-top: 1rem"><MemberCard member={post.author} /></div>
            <p style="margin: 1.1rem 0 0; color: var(--paper); font-size: 1.08rem">{post.body}</p>
            <div class="card-meta" style="margin-top: 1.25rem"><span class="muted">{post.replies} replies · counts hidden by default</span><button type="button" class="btn btn-quiet">Reply</button></div>
          </article>
        {/each}
      </div>
    </section>
  {/if}
</AppShell>
