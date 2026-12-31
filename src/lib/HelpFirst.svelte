<svelte:options css="injected" />
<!-- F337, F338: he asked for a person, and it had not gone when he pressed Log out or Delete. Plain on purpose. It says only what MCSA has answered. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<script lang="ts">
  import { crisisLines } from './generated/crisis-lines';
  import type { helpFirst } from './one-more-try.svelte';
  let { first, deleting = false, busy, again, go, stay }: { first: ReturnType<typeof helpFirst>; deleting?: boolean; busy: boolean; again: () => void; go: () => void; stay: () => void } = $props();
  const how = $derived(first.how), leave = $derived(deleting ? 'Delete my account' : 'Log out'), nothing = $derived(deleting ? ' Nothing is deleted yet.' : '');
  let head = $state<HTMLElement>();
  $effect(() => { void how; head?.focus(); });
</script>

<div>
  <h1 tabindex="-1" bind:this={head}>{how === 'sent' || how === 'alone' ? 'Your request reached the on-call team' : how === 'trying' ? 'Your request for a person has not gone yet' : how === 'no' ? 'Your request did not reach the on-call team' : how === 'ask' ? 'Did you ask for help in the last few minutes?' : 'Your request has not gone'}</h1>
  <div role="status">
    {#if how === 'trying'}<p>Trying once more. This takes 15 seconds at most. You can call now.</p>
    {:else if how === 'sent'}<p>{deleting ? 'Nothing is deleted yet. If they write back, you can only read it while you have your account.' : 'You are not logged out yet. If they write back, you can only read it while you are signed in.'}</p>
    {:else if how === 'alone'}<p>It went without your name. They cannot reply to you in the app. Please call a number now.{nothing}</p>
    {:else if how === 'ask'}<p>This phone cannot say if a request of yours is still waiting. If you asked, please call a number now.{nothing}</p>
    {:else if how === 'no'}<p>Please call a number now.{nothing}</p>
    {:else}<p>We cannot say that anybody has seen it. Please call a number now. {deleting ? 'Deleting your account waits until your request has gone.' : 'If you stay signed in, it can still go when there is signal. If you log out, it will not be sent.'}</p>{/if}
  </div>
  <ul>{#each crisisLines.filter((l) => l.href.startsWith('tel:')).slice(0, 3) as l (l.href)}<li><a href={l.href}>{l.name}: {l.number}</a></li>{/each}</ul>
</div>
{#if how === 'trying' || !busy}<button type="button" class="lk-btn wide" onclick={stay}>{deleting ? 'Keep my account' : 'Stay signed in'}</button>{/if}
{#if how === 'waits'}<button type="button" class="lk-btn wide ghost" aria-disabled={busy} onclick={again}>Try again</button>{/if}
{#if how === 'ask'}<button type="button" class="lk-btn wide ghost" onclick={() => first.yes()}>Yes, I asked</button>{/if}
{#if how !== 'trying' && !(deleting && how === 'waits')}<button type="button" class="lk-btn wide ghost" aria-disabled={busy} data-action={deleting ? undefined : 'logOutNow'} onclick={go}>{busy ? 'One moment…' : how === 'waits' ? 'Log out: my request will not be sent' : how === 'ask' ? `No, ${leave[0].toLowerCase()}${leave.slice(1)}` : leave}</button>{/if}

<style>
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  div:first-of-type { flex: 1; }
  p { margin: 12px 0 0; line-height: 1.5; }
  ul { list-style: none; margin: 14px 0 0; padding: 0; }
  li a { display: flex; align-items: center; min-height: 48px; color: inherit; font-weight: 700; }
</style>
