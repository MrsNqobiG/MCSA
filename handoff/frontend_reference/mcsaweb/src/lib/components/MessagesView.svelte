<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import MemberCard from '$components/MemberCard.svelte';
  import { mockAdapter } from '$adapters/index';
  import { copy } from '$lib/i18n/en';
  import type { MessagesData } from '$contracts/app';
  let data: MessagesData | null = null;
  let status = 'loading';
  let toast = '';
  onMount(async () => { const result = await mockAdapter.getMessages(); if (result.ok) { data = result.data; status = 'success'; } else status = 'error'; });
  function startMessage() { toast = 'Nothing sent yet. Add your own words, then tap send.'; window.setTimeout(() => (toast = ''), 2600); }
</script>

<AppShell active="messages">
  <section class="hero">
    <span class="eyebrow upper">05 · MESSAGES</span>
    <h1 class="display">Keep the thread warm.</h1>
    <p>Messages are for the one-to-one things. Nothing posts, sends or shares in your name without your tap.</p>
    <div class="hero-actions"><button class="btn btn-primary" type="button" on:click={startMessage}>Write a message <span aria-hidden="true">↗</span></button><span class="demo-badge">{copy.demo}</span></div>
  </section>

  {#if status === 'loading'}
    <div class="empty-state">Opening the thread...</div>
  {:else if status === 'error'}
    <div class="empty-state">Messages are waiting for a better signal.</div>
  {:else if data}
    <section aria-labelledby="inbox-title">
      <div class="section-intro"><div><span class="eyebrow upper">YOUR INBOX</span><h2 id="inbox-title" class="display">A few good people.</h2></div><span class="muted">{data.threads.length} threads · synthetic</span></div>
      <div class="card card-pad list">
        {#each data.threads as thread}
          <button type="button" class="list-item" style="width: 100%; background: transparent; color: inherit; border-left: 0; border-right: 0; text-align: left" on:click={startMessage}>
            <MemberCard member={thread.participant} compact />
            <div style="min-width: 0; flex: 1"><p style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--sand)">{thread.preview}</p><small class="muted">{thread.participant.handle === '@grootman_s' ? 'Grootman design stop · placeholder' : `${thread.messageCount} messages`}</small></div>
            <span class="list-side">{thread.participant.handle === '@grootman_s' ? 'PLACEHOLDER' : thread.unread ? 'NEW' : thread.timeLabel}</span>
          </button>
        {/each}
      </div>
    </section>
    <div class="status-line" style="margin-top: 1rem"><span class="status-dot"></span><span>{copy.saved} · demo composer</span></div>
  {/if}
</AppShell>

{#if toast}<div class="toast" role="status">{toast}</div>{/if}
