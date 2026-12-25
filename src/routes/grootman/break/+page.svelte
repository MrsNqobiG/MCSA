<!-- GM-34 Take a break (F148): how long, what his men are told, and one tap back. No reason is asked, and none is kept. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  // svelte-ignore state_referenced_locally
  let until = $state(form?.until || (data.away?.backOn ? 'day' : 'open'));
  const send = () => { busy = true; return async ({ update }: { update: (o: { reset: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; }; };
</script>

<svelte:head><title>Take a break · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="rest" data-screen-code="GM-34" data-break={data.away ? 'on' : 'off'}>
  <h1>{data.away ? "You're on a break" : 'Take a break'}</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if !data.men && !data.away}
    <p role="status">You don't walk with anyone yet, so there is nothing to pause.</p>
  {:else}
    {#if data.away}
      <p>{data.away.backOn ? `Until ${dayOf(data.away.backOn)}. It ends by itself on that day.` : 'Until you come back.'}</p>
      <form method="POST" action="?/back" use:enhance={send}><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : "I'm back"}</button></form>
      <h2>Change the day</h2>
    {:else}
      <p>Rest is part of the walk. Nobody asks you why.</p>
    {/if}
    <form method="POST" action="?/start" use:enhance={send}>
      <fieldset>
        <legend>How long?</legend>
        <label class="pick"><input type="radio" name="until" value="open" bind:group={until} /> <span>Until I come back</span></label>
        <label class="pick"><input type="radio" name="until" value="day" bind:group={until} /> <span>Until a day</span></label>
      </fieldset>
      {#if until === 'day'}<label class="day">The day you're back <input type="date" name="day" min={data.first} max={data.last} required defaultValue={form?.day || data.away?.backOn || ''} /></label>{/if}
      {#if !data.away}
        <section class="lk-card lk-pad" aria-labelledby="gb-t">
          <h2 id="gb-t">What happens</h2>
          <ul>
            <li>Your men see that you're on a break, and the day if you pick one. Nothing else.</li>
            <li>The team can see which men you walk with. Any of them can ask for another grootman while you rest.</li>
            <li>A time you planned to talk with one of them is called off.</li>
            <li>What they shared with you stays. It waits, and nothing chases you.</li>
          </ul>
        </section>
      {/if}
      <button class="lk-btn wide" class:ghost={!!data.away} disabled={busy}>{busy ? 'One moment…' : data.away ? 'Save the change' : 'Start my break'}</button>
    </form>
    <p>If something heavy is behind it, you deserve help too. <a href="/help" data-sveltekit-reload>Open the help options</a></p>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .rest, form { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  h2 { margin: 0; }
  .err { font-weight: 700; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-weight: 700; padding: 0; font-size: calc(16px * var(--lk-a)); }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { accent-color: var(--t-accent); width: 24px; height: 24px; flex: none; margin: 0; }
  .day { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  .day input { min-height: 48px; width: 100%; box-sizing: border-box; padding: 0 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-card); }
  section { margin: 0; }
  ul { margin: 8px 0 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
