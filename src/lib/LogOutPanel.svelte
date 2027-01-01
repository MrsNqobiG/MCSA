<svelte:options css="injected" />
<!-- F42 (N38): before a log-out he reads what goes from this phone. A log-out used to take his journal with one tap. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { goes, type Goes } from './log-out';
  import HelpFirst from './HelpFirst.svelte';
  import { helpFirst, type Tried } from './one-more-try.svelte';
  let { who, half, trying, ended, demo, numbers, out, stay, off, tryHelp, line }: { who: string; half: boolean; trying: boolean; ended: string; demo: string; numbers: () => void; out: () => Promise<void>; stay: () => void; off: () => void; tryHelp: (told: boolean) => Promise<Tried>; line: string } = $props();
  const first = helpFirst(() => tryHelp(told)); // F338: his request for a person goes before he is logged out
  // he opened HELP: a log-out with nothing waiting goes on, as before. One that stopped at his request does not, and he is told when he is back
  let gone = false, over = false, told = false; // told: he has read here that his request has not gone
  const leftIt = () => { if (!over) { over = true; off(); } };
  $effect(() => () => { gone = true; if (first.how) leftIt(); });
  const staying = () => { over = true; first.end(); stay(); };
  let g = $state<Goes | undefined>(), busy = $state(false), head = $state<HTMLElement>();
  $effect(() => { void half; head?.focus(); });
  const answered = $derived(/^(sent|refused)/.test(line)); // it went, or was refused, while he reads this: 'nobody has seen it' is no longer known to be true
  $effect(() => { // looked at again once it is answered: the copy on the phone goes a moment after the answer
    if (half) return;
    const t = setTimeout(() => void goes(who).then((r) => { g = r; told ||= !!r?.asked; }), answered ? 500 : 0); return () => clearTimeout(t);
  });
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const mine = $derived(g ? [g.journal && n(g.journal, 'journal entry', 'journal entries'), g.goals && n(g.goals, 'goal', 'goals')].filter(Boolean).join(' and ') : '');
  async function go() {
    if (busy) return;
    busy = true;
    if (!half && !first.how) {
      const none = await first.clear();
      if (!none && gone) leftIt();
      if (!none || over) { busy = false; return; }
    }
    over = true;
    await out(); // out: the page is on its way. No answer: `half`
    busy = over = false;
  }
  async function again() { if (busy) return; busy = true; const ok = await first.clear(); busy = false; if (ok) void go(); }
</script>

<div class="lk leave">
  {#if half}
    <div>
      <h1 tabindex="-1" bind:this={head}>This phone is cleared</h1>
      <p>But MCSA didn't answer, so your sign-in here has not ended yet. It ends by itself when MCSA is next opened here with signal. Until then, don't hand this phone on.</p>
      {#if ended}<p class="only">{ended}</p>{#if demo}<p>{demo}</p>{/if}{/if}
    </div>
    {#if ended}<button class="lk-btn wide" onclick={numbers}>See the help numbers</button>{/if}
    <button class="lk-btn wide {ended ? 'ghost' : ''}" aria-disabled={busy} onclick={go}>{busy ? 'One moment…' : 'Try again'}</button>
    <a class="lk-btn wide ghost" href="/" data-sveltekit-reload>Close</a>
  {:else if first.how}<HelpFirst {first} {busy} {again} {go} stay={staying} />
  {:else}
    <div>
      <h1 tabindex="-1" bind:this={head}>Log out of this phone?</h1>
      <div role="status">
        {#if g === undefined}<p>Looking at what is kept here…</p>
        {:else if g === null}<p class="only">Your journal and goals are only on this phone. If you have any, logging out deletes them for good.</p>
        {:else if mine}<p class="only">You have {mine} on this phone and nowhere else. Logging out deletes {g.journal + g.goals === 1 ? 'it' : 'them'} for good.</p>{/if}
        {#if (g?.asked || trying) && !answered}<p class="only">Your request for a person may not have gone yet. Please use a number now.</p>{/if}<!-- MCSA's answer may be what was lost, so never "nobody has seen it" ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
        {#if g?.unsent}<p class="only">{n(g.unsent, 'thing is', 'things are')} still waiting on this phone. Logging out deletes {g.unsent === 1 ? 'it' : 'them'}. Wait for signal if you can.</p>{/if}
      </div>
      <p>Everything else MCSA kept on this phone for you goes too, like finished lessons, your week in check-ins and words you haven't shared yet. Settings on this phone, like dark mode, start again for anyone who uses it. The help numbers stay. Your account and what you already sent are safe: sign in again any time.</p>
      {#if g === null || g?.journal}<p><a class="keep" href="/journal">Open my journal to save a copy first</a></p>{/if}
    </div>
    {#if !busy}<button class="lk-btn wide" onclick={staying}>Stay</button>{/if}
    <button class="lk-btn wide ghost" aria-disabled={busy} data-action="logOutNow" onclick={go}>{busy ? 'One moment…' : 'Log out'}</button>
  {/if}
</div>

<style>
  .leave { display: flex; flex-direction: column; gap: 14px; flex: 1; position: static; overflow: visible; background: none; } /* the panel around it holds the edges */
  .leave > div { flex: 1; }
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  p { margin: 12px 0 0; line-height: 1.5; }
  .only { font-weight: 700; }
  .keep { text-decoration: underline; min-height: 48px; display: inline-flex; align-items: center; color: inherit; font-weight: 700; }
</style>
