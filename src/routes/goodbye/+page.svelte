<!-- N104 Goodbye (made real in F34, 22 Dec 2026). He comes here from the deletion. His one-time ticket and his own counts come in
     a ten-minute cookie that scripts can't read, and the server takes it out as soon as this page opens. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { send } from '$lib/recovered-client';

  // ⟦COPY-UNREVIEWED⟧
  const GAVE = [['day you showed up', 'days you showed up'], ['post you shared', 'posts you shared'], ['answer you gave a brother', 'answers you gave a brother'], ['Respect you gave', 'Respects you gave'], ['shoutout you gave', 'shoutouts you gave']];
  const OPEN_HELP = 'A help request of yours that is still open then stays with the on-call team, with what you wrote in it but without your name. Nobody can answer you here after that.'; // ⟦LAWYER-UNSIGNED⟧ ⟦CLINICIAN-UNSIGNED⟧
  let { data } = $props();
  const ticket = $derived(data.ticket), gave = $derived(data.gave.flatMap((n, i) => (n ? [`${n} ${GAVE[i][n === 1 ? 0 : 1]}`] : [])));
  let shown = $state(false);
  let words = $state(''), busy = $state(false), sent = $state(false), said = $state('');
  let list = $state<HTMLElement>(), thanks = $state<HTMLElement>();

  async function answer() {
    if (busy) return;
    if (!words.trim()) { said = 'Write a few words first, or just leave it.'; return; }
    busy = true; said = '';
    const r = await send(fetch, 'POST', '/api/goodbye', { ticket, words });
    busy = false;
    if (r.ok) { sent = true; words = ''; setTimeout(() => thanks?.focus()); return; }
    said = r.reason === 'offline' ? "MCSA didn't answer. Your words are still here. Check your signal and send again."
      : r.reason === 'used' ? 'We have an answer from you already.' : 'That did not go. Your words are still here. Try again later, or leave it.';
  }
</script>

<svelte:head><title>Goodbye · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="goodbye-page" data-screen-code="N104" data-state={ticket ? 'left' : 'plain'}>
    <h1>Goodbye</h1>

    <section class="panel">
      <p class="lead-voice">Thanks for every word you gave the brothers here, mfethu. The door stays open.</p>
      {#if gave.length}
        {#if shown}<ul tabindex="-1" bind:this={list} aria-label="What you gave">{#each gave as g (g)}<li>{g}</li>{/each}</ul>
        {:else}<button class="lk-btn ghost" onclick={() => { shown = true; setTimeout(() => list?.focus()); }}>See what you gave</button>{/if}
      {/if}
    </section>

    {#if ticket}
      <section class="panel" aria-labelledby="bye-q">
        {#if sent}<p tabindex="-1" bind:this={thanks} role="status">Thank you. We have it, without your name.</p>
        {:else}
          <h2 id="bye-q"><label for="bye-words">Anything we could do better?</label></h2>
          <p class="meta" id="bye-how">You can skip this. We keep your answer without your name, so we can't find it again for you or answer it. Leave out anything that says who you are.</p>
          <textarea id="bye-words" rows="4" maxlength="1000" aria-describedby="bye-how" bind:value={words}></textarea>
          <HeavyOffer text={words} verb="send" />
          <button class="lk-btn" aria-disabled={busy} onclick={answer}>{busy ? 'Sending…' : 'Send'}</button>
          <p role="status">{said}</p>
        {/if}
      </section>
    {/if}

    <section class="panel" aria-labelledby="bye-data">
      <h2 id="bye-data">Your data</h2>
      {#if ticket}
        <p>What MCSA kept for you on this phone is gone. Your account is deleted {data.days} days after you asked. {OPEN_HELP}</p>
        <p>Changed your mind before then? Sign in with your handle and passphrase, and choose to keep it.</p>
      {:else}<p>If you asked us to delete your account, it goes {data.days} days after you asked. Before then you can sign in and keep it. {OPEN_HELP}</p>{/if}
      <p>The help page opens in any browser, with no account.</p>
    </section>

    <div class="acts">
      <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
      <a class="lk-btn ghost wide" href="/" data-sveltekit-reload>Back to MCSA start</a>
    </div>
  </main>
</LookPage>

<style>
  .goodbye-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel h2 { margin: 0; }
  ul { margin: 0; padding-left: 20px; }
  ul:focus, [role='status']:focus { outline: none; }
  .lead-voice { font: 500 calc(22px * var(--lk-a)) / 1.25 var(--lk-display); color: var(--t-text); }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
