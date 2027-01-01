<!-- GM-40 to GM-42, GM-45 in part (F148, F149). A person chooses, never a computer: the list is in order of who has the most room, with
     the men who speak his language first. Handles, days and what each man shows on his own profile: never a goal, a message or a reason. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import GrootWarnings from './GrootWarnings.svelte';
  import { FMT_DAY, dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  let note = $state<HTMLElement>();
  const send = () => async ({ update }: { update: () => Promise<void> }) => { await update(); note?.focus(); };
  const warned = (g: { grootman: string; since: string }) => data.warnings.list.find((w) => w.grootman === g.grootman && w.on >= g.since);
  const about = (x: { province: string | null; languages: string[] }) => [x.province, x.languages.join(', ')].filter(Boolean).join(' · ');
</script>

{#snippet each(grootman: string, men: string[])}
  <ul class="men">{#each men as man (man)}{@const h = data.handovers[`${grootman}/${man}`]}
    <li data-man={man}><span>{man}: {h?.waits ? 'he waits for him' : h?.asked ? `asked on ${FMT_DAY.format(new Date(h.asked))}, no answer yet` : 'not asked yet'}</span>
      {#if !h}<form method="POST" action="?/choose" use:enhance={send}><input type="hidden" name="grootman" value={grootman} /><input type="hidden" name="man" value={man} /><button class="lk-btn wide ghost" aria-label="Let him choose: {man}">Let him choose</button></form>{/if}</li>
  {/each}</ul>
{/snippet}

<svelte:head><title>Grootmen · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-40">
  <h1>Grootmen</h1>
  {#if form?.message}<p class="err" role="status" tabindex="-1" bind:this={note}>{form.message}</p>{/if}
  {#if data.paused.length}
    <h2>Paused while a report is looked at</h2>
    <p>These men have nobody walking with them for now. Speak to them first. They can ask for another grootman themselves. "Let him choose" asks a man if he waits or wants somebody else. Don't tell them why.</p>
    <ul>{#each data.paused as g (g.grootman)}
      <li class="lk-card lk-pad" data-paused={g.grootman}>
        <h3>{g.grootman}</h3>
        <p>Since {FMT_DAY.format(new Date(g.since))}. It opens again when the last open report about him is decided.</p>
        <p>Walks with: {g.men.join(', ')}</p>
        {@render each(g.grootman, g.men)}
        {#if warned(g)}<p>He was warned on {FMT_DAY.format(new Date(warned(g)!.on))}. It is under Warnings below.</p>
        {:else}<details>
          <summary>Warn him</summary>
          <form method="POST" action="?/warn" use:enhance={send}>
            <input type="hidden" name="grootman" value={g.grootman} />
            <p>Do this before the report is decided. He keeps his role and his men, and they are not told. It opens again when the report is decided. He can ask once for a second look by another admin.</p>
            <label class="why">What he should know <textarea name="note" rows="3" maxlength="300" required></textarea></label>
            <p>He reads this, and so do admins. Don't name who reported him, or say what could give them away.</p>
            <button class="lk-btn wide" aria-label="Send the warning: {g.grootman}">Send the warning</button>
          </form>
        </details>{/if}
        <details>
          <summary>End his grootman role</summary>
          <form method="POST" action="?/end" use:enhance={send}>
            <input type="hidden" name="grootman" value={g.grootman} />
            <p>Do this before the report is decided. It happens at once: he no longer walks with these men, and he can't undo it. He is told that it ended; his men are told it is not about them. An admin can give it back.</p>
            <label class="why">Why <textarea name="note" rows="3" maxlength="300" required></textarea></label>
            <p>He reads this, and so do admins. Don't name who reported him, or say what could give them away.</p>
            <label class="pick"><input type="checkbox" name="sure" required /> <span>I am sure</span></label>
            <button class="lk-btn wide" aria-label="End his role: {g.grootman}">End his role</button>
          </form>
        </details>
      </li>
    {/each}</ul>
  {/if}
  {#if data.ended.length}
    <h2>Roles that were ended</h2>
    <ul>{#each data.ended as e (e.grootman)}{@const l = data.looks[e.grootman]}
      <li class="lk-card lk-pad" id="ended-{e.grootman}" data-ended={e.grootman}>
        <h3>{e.grootman}</h3>
        <p>Ended on {FMT_DAY.format(new Date(e.on))}{e.by ? ` by ${e.by}` : ''}. {e.note}</p>
        {#if l}
          <h4>He asked for a second look on {FMT_DAY.format(new Date(l.on))}</h4>
          <p class="said">{l.said ?? "His words can't be read just now. Open the page again in a moment."}</p>
          {#if l.answer}<p><b>{l.answer.outcome === 'stays' ? 'The decision stays.' : 'The decision changes.'}</b> {l.answer.reason ?? ''}</p>
          {:else if l.canAnswer}
            <form method="POST" action="?/look" use:enhance={send}>
              <input type="hidden" name="look" value={l.id} />
              <fieldset>
                <legend>Your answer</legend>
                <label class="pick"><input type="radio" name="outcome" value="stays" required /> <span>The decision stays</span></label>
                <label class="pick"><input type="radio" name="outcome" value="changes" required /> <span>The decision changes<small>He gets the role back at once, and starts with nobody.</small></span></label>
              </fieldset>
              <label class="why">Why. He reads this. Don't name who reported him. <textarea name="reason" rows="3" maxlength="300" required></textarea></label>
              <button class="lk-btn wide" aria-label="Send the answer: {e.grootman}">Send the answer</button>
            </form>
          {:else}<p>You ended this role, or it is about you, so another admin answers.</p>{/if}
        {/if}
        <form method="POST" action="?/back" use:enhance={send}><input type="hidden" name="grootman" value={e.grootman} /><button class="lk-btn wide ghost" aria-label="Give it back: {e.grootman}">Give it back</button></form>
      </li>
    {/each}</ul>
    {#if data.next}<p><a class="next" href="/admin/grootmen?pages={data.next}#ended-{data.ended.at(-1)?.grootman}">Show older ones</a></p>{/if}
  {/if}
  <GrootWarnings warnings={data.warnings} {send} />
  <h2>Men who asked for a grootman</h2>
  <p>The longest wait first. You suggest; both men must say yes. A grootman walks with at most {data.most}, or fewer where you set it.</p>
  <p><a href="/admin/grootmen/places">Grootmen and their places</a></p>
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
    <p>These men have nobody walking with them for now. They can ask for another grootman themselves. "Let him choose" asks a man if he waits or wants somebody else; if he does, he is under the men who asked.</p>
    <ul>{#each data.resting as g (g.grootman)}
      <li class="lk-card lk-pad" data-resting={g.grootman}>
        <h3>{g.grootman}</h3>
        <p>Since {FMT_DAY.format(new Date(g.since))}. {g.backOn ? `Back on ${dayOf(g.backOn)}.` : 'He has not said when he is back.'}</p>
        <p>Walks with: {g.men.join(', ')}</p>
        {@render each(g.grootman, g.men)}
      </li>
    {/each}</ul>
  {:else}<p role="status">Nobody is on a break.</p>{/if}
  <p><a href="/admin/grootmen/support">Support talks with grootmen</a></p>
  <p><a href="/admin/grootmen/settings">Grootman settings</a></p>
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
  h4 { margin: 0; font-size: calc(16px * var(--lk-a)); }
  .said { white-space: pre-wrap; }
  h3 { margin: 0; font-size: calc(18px * var(--lk-a)); overflow-wrap: anywhere; }
  .men li { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px solid var(--t-line); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-weight: 700; padding: 0; font-size: calc(16px * var(--lk-a)); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-size: calc(16px * var(--lk-a)); }
  .why { display: flex; flex-direction: column; gap: 6px; font-size: calc(16px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; color: inherit; background: var(--t-surface); border: 1px solid var(--t-line); border-radius: 3px; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { accent-color: var(--t-accent); width: 24px; height: 24px; flex: none; margin: 0; }
  .pick span { overflow-wrap: anywhere; }
  .pick small { display: block; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
