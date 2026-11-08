<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import { mockAdapter } from '$adapters/index';
  import { copy } from '$lib/i18n/en';
  import type { StaffData } from '$contracts/app';
  export let role: 'pro' | 'staff' = 'pro';
  let data: StaffData | null = null;
  let status = 'loading';
  onMount(async () => { const result = await mockAdapter.getStaff(); if (result.ok) { data = result.data; status = 'success'; } else status = 'error'; });
</script>

<AppShell active={role}>
  <section class="hero">
    <span class="eyebrow upper">{role === 'pro' ? '08 · FOR PROS' : '09 · STAFF'}</span>
    <h1 class="display">{role === 'pro' ? 'Care that meets a man where he is.' : 'A calmer view of the circle.'}</h1>
    <p>{role === 'pro' ? 'A future referral rail into care, designed to keep the man in control of his next step.' : 'A future role-aware view for moderators and staff. No clinical conclusions here.'}</p>
    <div class="hero-actions"><span class="demo-badge">{copy.demo}</span><span class="unsigned">DRAFT PLACEHOLDER</span></div>
  </section>

  {#if status === 'loading'}
    <div class="empty-state">Loading the draft view...</div>
  {:else if status === 'error'}
    <div class="empty-state">This draft needs a better signal.</div>
  {:else if data}
    <div class="card-grid three">
      <article class="card card-pad"><span class="upper">ACTIVE REFERRALS</span><h2 class="display" style="font-size: 3.4rem; margin-top: 0.8rem">{data.activeReferrals}</h2><p class="card-copy">Synthetic count only. Not a care record.</p></article>
      <article class="card card-pad"><span class="upper">FOLLOW-UPS</span><h2 class="display" style="font-size: 3.4rem; margin-top: 0.8rem">{data.followUps}</h2><p class="card-copy">A future human-led workflow.</p></article>
      <article class="card card-pad"><span class="upper">ROLE</span><h2 class="display" style="font-size: 2.3rem; margin-top: 0.8rem">{role === 'pro' ? 'Care partner' : 'Circle steward'}</h2><p class="card-copy">Permissions and data rules are still open.</p></article>
    </div>
    <section style="margin-top: 3.4rem" aria-labelledby="role-notes-title">
      <div class="section-intro"><div><span class="eyebrow upper">OPEN VIEW</span><h2 id="role-notes-title" class="display">What this is showing.</h2></div></div>
      <div class="card card-pad list">
        {#each data.notes as note}
          <div class="list-item"><div><h3>{note.label}</h3><p>{note.detail}</p></div><span class="list-side">{note.value}</span></div>
        {/each}
      </div>
    </section>
  {/if}
</AppShell>
