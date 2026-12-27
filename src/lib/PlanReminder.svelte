<!-- F48 (N91, N92, BM-09): his own reminder for one Plan. Opt-in, off by default, at the days and time he picks (operator, 29 Oct).
     Kept with the Plan on his phone. It shows on Home when he opens the app; nothing can reach a closed app yet. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Remind } from '$lib/goals.js';
  let { remind, busy, save }: { remind: Remind | undefined; busy: boolean; save: (r: { days: number[]; at: string } | null) => Promise<string> } = $props();
  const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']] as const;
  let open = $state(false), days = $state<number[]>([]), at = $state(''), error = $state('');
  let first = $state<HTMLInputElement>(), opener = $state<HTMLButtonElement>();
  const words = $derived(!remind ? '' : `${remind.days.length === 7 ? 'Every day' : DAYS.filter(([d]) => remind.days.includes(d)).map(([, n]) => n).join(', ')} at ${remind.at}`);
  async function start() { days = remind ? [...remind.days] : []; at = remind?.at ?? ''; error = ''; open = true; await tick(); first?.focus(); }
  async function close() { open = false; await tick(); opener?.focus(); }
  let time = $state<HTMLInputElement>();
  const noDay = $derived(!!error && !days.length), noTime = $derived(!!error && !!days.length && !at);
  async function send(r: { days: number[]; at: string } | null) {
    if (busy) return;
    error = ''; await tick(); // the same words twice are said twice
    error = await save(r);
    if (!error) return close();
    if (r) { await tick(); if (noDay) first?.focus(); else if (noTime) time?.focus(); }
  }
  const submit = (e: SubmitEvent) => { e.preventDefault(); void send({ days: $state.snapshot(days), at }); };
</script>

<section class="open-row" aria-labelledby="pr-h">
  <h2 id="pr-h">Reminder</h2>
  <p>{remind ? words : 'None. You choose if you want one.'}</p>
  <p class="meta">It shows on Home when you open the app signed in. Your phone will not ring, and Home never names the Plan.</p>
  {#if open}
    <form onsubmit={submit} novalidate>
      <fieldset aria-describedby={noDay ? 'pr-err' : undefined}>
        <legend>Which days?</legend>
        {#each DAYS as [d, name], i (d)}<label class="pick">{#if i === 0}<input bind:this={first} type="checkbox" value={d} bind:group={days} />{:else}<input type="checkbox" value={d} bind:group={days} />{/if}<span>{name}</span></label>{/each}
      </fieldset>
      <label class="time" for="pr-at">What time?</label>
      <input id="pr-at" type="time" bind:this={time} bind:value={at} aria-invalid={noTime} aria-describedby={noTime ? 'pr-err' : undefined} />
      <p id="pr-err" class="err" role="alert">{error}</p>
      <div class="row"><button type="submit" class="lk-btn" aria-disabled={busy}>Save the reminder</button><button type="button" class="lk-btn ghost" onclick={close}>Cancel</button></div>
    </form>
  {:else}
    <div class="row">
      <button type="button" class="lk-btn ghost" bind:this={opener} onclick={start}>{remind ? 'Change the reminder' : 'Set a reminder'}</button>
      {#if remind}<button type="button" class="lk-btn ghost" aria-disabled={busy} onclick={() => send(null)}>Turn it off</button>{/if}
    </div>
    <p class="err" role="alert">{error}</p>
  {/if}
</section>

<style>
  .open-row { margin: 0 16px; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); } /* G112: open, without a card */
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  p { margin: 0; line-height: 1.5; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .meta { margin: 8px 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .err { font-weight: 700; }
  p.err:empty { padding: 0; background: none; box-shadow: none; } /* nothing to say: no empty strip */
  form { display: flex; flex-direction: column; gap: 8px; }
  fieldset { border: 0; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(132px, 100%), 1fr)); }
  legend, .time { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .pick { display: flex; align-items: center; gap: 10px; min-height: 48px; font-size: calc(15px * var(--lk-a)); }
  .pick input { width: 24px; height: 24px; flex: none; }
  input[type='time'] { min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; width: 100%; box-sizing: border-box; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
  .row > * { flex: 1 1 120px; }
</style>
