<!-- GM-40 to GM-42, GM-45 in part (F148, F149). A person chooses, never a computer: the list is in order of who has the most room, with
     the men who speak his language first. Handles, days and what each man shows on his own profile: never a goal, a message or a reason. -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY, dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  let note = $state<HTMLElement>();
  const send = () => async ({ update }: { update: () => Promise<void> }) => { await update(); note?.focus(); };
  const about = (x: { province: string | null; languages: string[] }) => [x.province, x.languages.join(', ')].filter(Boolean).join(' · ');
</script>

<svelte:head><title>Grootmen · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-40">
  <h1>Grootmen</h1>
  {#if form?.message}<p class="err" role="status" tabindex="-1" bind:this={note}>{form.message}</p>{/if}
  {#if data.paused.length}
    <h2>Paused while a report is looked at</h2>
    <p>These men have nobody walking with them for now. Speak to them first. They can ask for another grootman themselves. Don't tell them why.</p>
    <ul>{#each data.paused as g (g.grootman)}
      <li class="lk-card lk-pad" data-paused={g.grootman}>
        <h3>{g.grootman}</h3>
        <p>Since {FMT_DAY.format(new Date(g.since))}. It opens again when the last open report about him is decided.</p>
        <p>Walks with: {g.men.join(', ')}</p>
      </li>
    {/each}</ul>
  {/if}
  <h2>Men who asked for a grootman</h2>
  <p>The longest wait first. You suggest; both men must say yes. A grootman walks with at most {data.most}.</p>
  {#if data.waiting.length}
    <ul>{#each data.waiting as w (w.askId)}
      <li class="lk-card lk-pad" data-ask={w.handle}>
        <h3>{w.handle}</h3>
        <p>Asked on {FMT_DAY.format(new Date(w.at))}. {w.language ? `Would like to talk in ${w.language}.` : 'Any language.'}{w.province ? ` ${w.province}.` : ''}</p>
        {#if w.offer}
          <p>{w.offer.handle} was suggested on {FMT_DAY.format(new Date(w.offer.at))}. Waiting for them to answer.</p>
          <form method="POST" action="?/withdraw" use:enhance={send}><input type="hidden" name="ask" value={w.askId} /><button class="lk-btn wide ghost" aria-label="Take the suggestion back: {w.handle}">Take the suggestion back</button></form>
        {:else if w.free.length}
          <form method="POST" action="?/suggest" use:enhance={send}>
            <input type="hidden" name="ask" value={w.askId} />
            <fieldset>
              <legend>Who could walk with him?</legend>
              {#each w.free as f}
                <label class="pick"><input type="radio" name="grootman" value={f.handle} required /> <span><b>{f.handle}</b><small>{f.places} places taken{f.speaksIt ? ` · speaks ${w.language}` : ''}{about(f) ? ` · ${about(f)}` : ''}</small></span></label>
              {/each}
            </fieldset>
            <button class="lk-btn wide" aria-label="Suggest him to {w.handle}">Suggest him</button>
          </form>
        {:else}<p><b>No grootman is free for him right now.</b> He keeps his place.</p>{/if}
      </li>
    {/each}</ul>
  {:else}<p role="status">Nobody is waiting.</p>{/if}

  <h2>Stepping back</h2>
  {#if data.leaving.length}
    <p>Speak to these men before the day. After it, they are told and can ask for another grootman.</p>
    <ul>{#each data.leaving as g (g.grootman)}
      <li class="lk-card lk-pad" data-leaving={g.grootman}>
        <h3>{g.grootman}</h3>
        <p>Steps back on {FMT_DAY.format(new Date(g.on))}.</p>
        <p>Walks with: {g.men.join(', ')}</p>
      </li>
    {/each}</ul>
  {:else}<p role="status">Nobody is stepping back.</p>{/if}

  <h2>On a break</h2>
  {#if data.resting.length}
    <p>These men have nobody walking with them for now. They can ask for another grootman themselves.</p>
    <ul>{#each data.resting as g (g.grootman)}
      <li class="lk-card lk-pad" data-resting={g.grootman}>
        <h3>{g.grootman}</h3>
        <p>Since {FMT_DAY.format(new Date(g.since))}. {g.backOn ? `Back on ${dayOf(g.backOn)}.` : 'He has not said when he is back.'}</p>
        <p>Walks with: {g.men.join(', ')}</p>
      </li>
    {/each}</ul>
  {:else}<p role="status">Nobody is on a break.</p>{/if}
  <p><a href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  .page, form { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .err { font-weight: 700; }
  section, li.lk-card { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; overflow-wrap: anywhere; }
  h3 { margin: 0; font-size: calc(18px * var(--lk-a)); overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-weight: 700; padding: 0; font-size: calc(16px * var(--lk-a)); }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { accent-color: var(--t-accent); width: 24px; height: 24px; flex: none; margin: 0; }
  .pick span { overflow-wrap: anywhere; }
  .pick small { display: block; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
