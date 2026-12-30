<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-46 (F357), the man's side. He reads it first; only he passes it on. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Server-only (csr = false). -->
<svelte:head><title>Notes to pass on</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-state={data.state}>
  <h1>Notes to pass on</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.done}<p class="box" role="status">{data.done}</p>{/if}
  {#if data.state === 'signed_out'}<p>Sign in to read these.</p><a class="back" href="/signin">Sign in</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This could not be loaded. Open this page again in a moment.</p>
  {:else if !data.notes.length}<p>Nobody has written a note for you to pass on.</p>
  {:else}
    <p>When a professional can't make your session, they can write a note for a colleague. You read it first. Nobody else gets it unless you say so, and you can still book without it.</p>
    {#each data.notes as n (n.id)}
      <section data-note={n.state}>
        <h2>From {n.from ?? 'a professional who has left'}{n.to ? `, for ${n.to}` : ''}</h2>
        <p>Written on {WHEN.format(n.at)}.</p>
        <details><summary>Read the note</summary><p class="msg">{n.text}</p></details>
        {#if n.state === 'stopped'}<p>You stopped this. {n.to ?? 'They'} can't open it.</p>
        {:else if n.state === 'passed'}
          <p>You passed this on to {n.to ?? 'a professional who has left'}.{n.to && !n.booked ? ' You have no booking with them now, so they can\'t open it.' : ''}</p>
          <form method="POST" action="?/stop"><input type="hidden" name="id" value={n.id} /><button class="ghost">Stop: don't let them open it</button></form>
        {:else if !n.to}<p>The colleague has left MCSA, so it can't be passed on.</p>
        {:else if !n.mayPass}<p>You took back your yes to notes, so this can't be passed on.</p>
        {:else if !n.booked}<p>To pass it on, book {n.to} first. You can also book somebody else, or nobody.</p><a class="back" href="/?screen=experts">Find a professional</a>
        {:else}
          <p>Pass it on to {n.to}? {data.consent.wording}</p>
          <form method="POST" action="?/pass"><input type="hidden" name="id" value={n.id} /><input type="hidden" name="wording" value={data.wording} /><button aria-label="{data.consent.yes} to {n.to}">{data.consent.yes}</button></form>
          <p>To say no, do nothing.</p>
        {/if}
      </section>
    {/each}
    <p>If something in a note is wrong, don't pass it on. Tell the professional you book in your own words, or <a href="/settings/contact">write to the team</a>.</p>
    <p>A note can say things about your health. If somebody else can see your screen, read it later.</p>
  {/if}
  <a class="back" href="/bookings">My bookings</a>
</main>

<style>
  section { border-top: 1px solid var(--line); padding-top: 12px; display: flex; flex-direction: column; gap: 10px; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 700; }
  p a { color: var(--ink); }
</style>
