<!-- A25, asking (F149): he asks for a grootman, or for another one; he says yes or no to the one suggested. No reason, no promise of when. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  let head = $state<HTMLElement>();
  const offer = $derived(data.ask?.offer ?? null);
  const stage = $derived(offer ? (offer.said ? 'said' : 'offer') : data.ask ? 'waiting' : data.groot ? 'another' : 'none');
  const title = $derived({ offer: 'We may have a grootman for you', said: 'You said yes', waiting: 'We are looking', another: 'Ask for another grootman', none: 'Ask for a grootman' }[stage]);
  const send = () => { busy = true; const was = stage; return async ({ update }: { update: (o: { reset: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; if (stage !== was) head?.focus(); }; };
</script>

<svelte:head><title>Ask for a grootman · Men's Conference SA</title></svelte:head>

{#snippet languages()}
  <label class="pick">The language you'd like to talk in
    <select class="lk-select" name="language">
      <option value="">Any</option>
      {#each data.languages as l}<option value={l}>{l}</option>{/each}
    </select>
  </label>
{/snippet}

<HelpLink />
<LookPage>
<main class="page" data-screen-code="A25" data-stage={stage}>
  <h1 tabindex="-1" bind:this={head}>{title}</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if !data.member}
    <p role="status">Asking for a grootman is for members.</p>
  {:else if offer}
    <section class="lk-card lk-pad" aria-labelledby="ga-o">
      <h2 id="ga-o" class="who">{offer.handle}</h2>
      {#if offer.province}<p>{offer.province}</p>{/if}
      {#if offer.languages.length}<p>Speaks {offer.languages.join(', ')}</p>{/if}
      <p>He has walked with men here before. He is not a counsellor. He sees only what you share with him.</p>
    </section>
    {#if offer.said}
      <p>Now it is up to him. We tell you either way.</p>
      <form method="POST" action="?/no" use:enhance={send}><button class="lk-btn wide ghost" disabled={busy}>I changed my mind</button></form>
    {:else}
      <p>Nothing starts unless you both say yes. If it's a no, nobody asks why, and we keep looking.</p>
      <form method="POST" action="?/yes" use:enhance={send}><button class="lk-btn wide" disabled={busy}>Yes, I'd walk with him</button></form>
      <form method="POST" action="?/no" use:enhance={send}><button class="lk-btn wide ghost" disabled={busy}>No, keep looking</button></form>
    {/if}
  {:else if data.ask}
    <p>You asked on {FMT_DAY.format(new Date(data.ask.at))}. A person on the team looks for a man who can walk with you. We can't say how long it takes.</p>
    <form method="POST" action="?/ask" use:enhance={send}>
      {#key data.ask.language}{@render languages()}{/key}
      <p>Now: {data.ask.language ?? 'any language'}.</p>
      <button class="lk-btn wide ghost" disabled={busy}>Change the language</button>
    </form>
    <form method="POST" action="?/stop" use:enhance={send}><button class="lk-btn wide ghost" disabled={busy}>Stop looking</button></form>
  {:else}
    {#if data.groot}
      <p>You don't have to say why. If you ask, you and {data.groot} stop walking together now. He is told that it ended, not why.</p>
      <p>What you shared with him goes from his pages at once.</p>
      {#if data.away}<p>He can't walk with you right now. <a class="line" href="/grootman/choose">You can also wait for him</a></p>{/if}
    {:else}
      <p>A grootman is a man who has walked this road and walks beside you. He is not a counsellor.</p>
    {/if}
    <p>A person on the team looks for him, never a computer. The team sees your handle, the language you pick, and what you show on your profile.</p>
    <form method="POST" action="?/ask" use:enhance={send}>
      {@render languages()}
      <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : data.groot ? 'End it and ask for another' : 'Ask for a grootman'}</button>
    </form>
  {/if}
  <p>This is not for right now. If you are not safe: <a class="line" href="/help" data-sveltekit-reload>Open the help options</a></p>
  <p><a href="/?screen=bigbro" data-sveltekit-reload>My grootman</a></p>
</main>
</LookPage>

<style>
  .page, form { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  p .line { display: flex; }
  .err { font-weight: 700; }
  section, li.lk-card { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; overflow-wrap: anywhere; }
  .pick { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  .pick select { min-height: 48px; width: 100%; font: inherit; }
  .page .who { font-family: inherit; font-size: calc(19px * var(--lk-a)); letter-spacing: 0; text-transform: none; color: var(--t-text); }
</style>
