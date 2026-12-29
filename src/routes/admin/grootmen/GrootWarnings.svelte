<!-- GM-44 (F438): the warnings that were given, those with a second look to answer first. Only an admin who did not warn him answers. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import { FMT_DAY } from '$lib/sa-time';
  import type { GivenWarning } from '$lib/server/grootman-warn';
  let { warnings, send }: { warnings: { list: GivenWarning[]; more: number }; send: SubmitFunction } = $props();
  const day = (at: string) => FMT_DAY.format(new Date(at)), gone = "This can't be read just now. Open the page again in a moment.";
</script>

{#if warnings.list.length}
  <h2>Warnings</h2>
  <ul>{#each warnings.list as w (w.id)}
    <li class="lk-card lk-pad" data-warned={w.grootman}>
      <h3>{w.grootman}</h3>
      <p>Warned on {day(w.on)}{w.by ? ` by ${w.by}` : ''}.</p>
      <p class="said">{w.note ?? gone}</p>
      {#if w.look}
        <h4>He asked for a second look on {day(w.look.on)}</h4>
        <p class="said">{w.look.said ?? gone}</p>
        {#if w.answer}<p><b>{w.answer.outcome === 'stays' ? 'The warning stays.' : 'The warning was taken back.'}</b> {w.answer.reason ?? ''}</p>
        {:else if w.canAnswer}
          <form method="POST" action="?/warnlook" use:enhance={send}>
            <input type="hidden" name="look" value={w.id} />
            <fieldset>
              <legend>Your answer</legend>
              <label class="pick"><input type="radio" name="outcome" value="stays" required /> <span>The warning stays</span></label>
              <label class="pick"><input type="radio" name="outcome" value="changes" required /> <span>Take the warning back</span></label>
            </fieldset>
            <label class="why">Why. He reads this. Don't name who reported him. <textarea name="reason" rows="3" maxlength="300" required></textarea></label>
            <button class="lk-btn wide" aria-label="Send the answer about the warning: {w.grootman}">Send the answer</button>
          </form>
        {:else}<p>You gave this warning, or it is about you, so another admin answers.</p>{/if}
      {/if}
    </li>
  {/each}</ul>
  {#if warnings.more}<p>{warnings.more} older {warnings.more === 1 ? 'warning is' : 'warnings are'} not shown here. Every one that waits for an answer is at the top.</p>{/if}
{/if}

<style>
  form { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  li.lk-card { display: flex; flex-direction: column; gap: 10px; }
  h2, h3, h4 { margin: 0; overflow-wrap: anywhere; }
  h3 { font-size: calc(18px * var(--lk-a)); }
  h4 { font-size: calc(16px * var(--lk-a)); }
  .said { white-space: pre-wrap; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-weight: 700; padding: 0; font-size: calc(16px * var(--lk-a)); }
  .why { display: flex; flex-direction: column; gap: 6px; font-size: calc(16px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; color: inherit; background: var(--t-surface); border: 1px solid var(--t-line); border-radius: 3px; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { accent-color: var(--t-accent); width: 24px; height: 24px; flex: none; margin: 0; }
  .pick span { overflow-wrap: anywhere; }
</style>
