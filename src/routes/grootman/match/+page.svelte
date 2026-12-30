<!-- GM-10 (F149): a man asked for a grootman, and the team thinks of him. What the man shows on his own profile, and the language he asked for. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  let busy = $state(false);
  let note = $state<HTMLElement>();
  const send = () => { busy = true; return async ({ update }: { update: () => Promise<void> }) => { await update(); busy = false; note?.focus(); }; };
</script>

<svelte:head><title>Could you walk with him? · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-10">
  <h1>Could you walk with him?</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.said}<p class="err" role="status" tabindex="-1" bind:this={note}>{form.said}</p>{/if}
  {#if data.offers.length}
    <p>Nothing starts unless you both say yes. You can say no, and nobody asks why.</p>
    <ul>{#each data.offers as o (o.id)}
      <li class="lk-card lk-pad">
        <h2 class="who">{o.handle}</h2>
        {#if o.language}<p>He would like to talk in {o.language}.</p>{/if}
        {#if o.province}<p>{o.province}</p>{/if}
        {#if o.languages.length}<p>Speaks {o.languages.join(', ')}</p>{/if}
        {#if o.said}<p><b>You said yes.</b> Now it is up to him.</p>{/if}
        <form method="POST" use:enhance={send}>
          <input type="hidden" name="id" value={o.id} />
          {#if !o.said}<button class="lk-btn wide" name="say" value="yes" disabled={busy} aria-label="Yes, I'll walk with him: {o.handle}">Yes, I'll walk with him</button>{/if}
          <button class="lk-btn wide ghost" name="say" value="no" disabled={busy} aria-label="{o.said ? 'I changed my mind' : 'Not this time'}: {o.handle}">{o.said ? 'I changed my mind' : 'Not this time'}</button>
        </form>
      </li>
    {/each}</ul>
  {:else if !form?.said}
    <p role="status">Nobody is waiting on your answer.</p>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .page, form { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .err { font-weight: 700; }
  section, li.lk-card { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .page .who { font-family: inherit; font-size: calc(19px * var(--lk-a)); letter-spacing: 0; text-transform: none; color: var(--t-text); }
</style>
