<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- N15, N16 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>My Net</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N15">
  <h1>My Net</h1>
  <p>Up to five men you trust. When you tap "Call my net", they get a line in MCSA. They see it when they next open the app, so it is not for an emergency.</p>
  {#if !data.open}<p class="box">Your Net is not open yet. The numbers on this page work now.</p>{/if}
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.said}<p class="box" role="status">{form.said}</p>{/if}
  {#if data.done}<p class="box" role="status">{data.done === 'asked' ? 'Asked. You see here when he says yes.' : 'Done. Nobody is told.'}</p>{/if}
  {#if !data.signedIn}<a class="back" href="/signin">Sign in to see your Net</a>
  {:else}
    {#each data.asks as a (a.handle)}
      <section class="fields" data-screen-code="N16">
        <h2>{a.handle} asks you to be in his Net</h2>
        <p>If you say yes, he can call his Net and you get a line in MCSA. You can say "I can't right now" each time, and he is not told. You two can also write to each other without asking first, once your messages are open.</p>
        <form method="POST" action="?/answer"><input type="hidden" name="handle" value={a.handle} />
          {#if data.open}<button name="yes" value="1" aria-label="Accept, for {a.handle}">Accept</button>{/if}
          <button class="ghost" name="yes" value="0" aria-label="Decline, for {a.handle}">Decline</button></form>
      </section>
    {/each}
    <h2>In your Net</h2>
    {#if data.members.length}
      <ul>{#each data.members as m (m.handle)}<li><p><b>{m.handle}</b>{m.state === 'in' ? '' : ': not yet'}</p><a class="back" href="/net/leave?with={encodeURIComponent(m.handle)}">Remove {m.handle}</a></li>{/each}</ul>
    {:else}<p>Nobody yet.</p>{/if}
    {#if data.open}
      {#if data.members.length < data.max}<a class="back" href="/net/invite">Invite someone</a>{:else}<p>Your Net is full.</p>{/if}
      {#if data.members.some((m) => m.state === 'in')}<a class="back" href="/net/call">Call my net</a>{/if}
    {/if}
    {#if data.nets.length}
      <h2>Nets you're in</h2>
      <ul>{#each data.nets as n (n.handle)}<li><p><b>{n.handle}</b></p><a class="back" href="/net/leave?of={encodeURIComponent(n.handle)}">Leave {n.handle}'s Net</a></li>{/each}</ul>
    {/if}
  {/if}
  <PlainNumbersBlock heading="Need help now? Call." showCopy={false} />
  <a class="back" href="/">Back to MCSA</a>
</main>
