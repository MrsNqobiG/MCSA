<svelte:options css="injected" />
<!-- F42 (N38): before a log-out he reads what goes from this phone. A log-out used to take his journal with one tap. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { goes, type Goes, type Tried } from './log-out';
  import { crisisLines } from './generated/crisis-lines';
  let { who, half, out, stay, tryHelp }: { who: string; half: boolean; out: () => Promise<void>; stay: () => void; tryHelp: () => Promise<Tried> } = $props();
  let g = $state<Goes | undefined>(), busy = $state(false), head = $state<HTMLElement>();
  let help = $state<'' | 'trying' | Exclude<Tried, 'none'>>(''); // F280: his request for a person had not gone when he pressed Log out
  let here = true; // "Stay" while the phone was still looking: then nothing may go on without him
  $effect(() => () => { here = false; });
  $effect(() => { if (!half) void goes(who).then((r) => { g = r; }); });
  $effect(() => { void half; void help; head?.focus(); });
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const mine = $derived(g ? [g.journal && n(g.journal, 'journal entry', 'journal entries'), g.goals && n(g.goals, 'goal', 'goals')].filter(Boolean).join(' and ') : '');
  async function go() {
    if (busy) return;
    if (!half && !help) {
      const look = setTimeout(() => { help = 'trying'; }, 300); // most men have nothing waiting: no flash
      busy = true;
      const r = await tryHelp();
      clearTimeout(look); busy = false;
      if (!here) return;
      if (r !== 'none') { help = r; return; }
      help = '';
    }
    busy = true;
    await out(); // out: the page is on its way. No answer: `half`
    busy = false;
  }
</script>

<div class="lk leave">
  {#if half}
    <div>
      <h1 tabindex="-1" bind:this={head}>This phone is cleared</h1>
      <p>But MCSA didn't answer, so your sign-in here has not ended yet. It ends by itself when MCSA is next opened here with signal. Until then, don't hand this phone on.</p>
    </div>
    <button class="lk-btn wide" aria-disabled={busy} onclick={go}>{busy ? 'One moment…' : 'Try again'}</button>
    <a class="lk-btn wide ghost" href="/" data-sveltekit-reload>Close</a>
  {:else if help}
    <!-- F280 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Plain on purpose: he asked for a person. It says only what MCSA has answered. -->
    <div>
      <h1 tabindex="-1" bind:this={head}>{help === 'sent' || help === 'alone' ? 'Your request reached the on-call team' : help === 'trying' ? 'Your request for a person has not gone yet' : help === 'no' ? 'Your request did not reach the on-call team' : help === 'ask' ? 'Did you ask for help in the last few minutes?' : 'Your request has not gone'}</h1>
      <div role="status">
        {#if help === 'trying'}<p>Trying once more. This takes 15 seconds at most. You can call now.</p>
        {:else if help === 'sent'}<p>You are still signed in. If they write back, you can only read it while you are signed in.</p>
        {:else if help === 'alone'}<p>It went without your name. They cannot reply to you in the app. Please call a number now.</p>
        {:else if help === 'ask'}<p>This phone cannot say if your request has gone. If you asked, please call a number now. Logging out deletes a request that is still waiting.</p>
        {:else if help === 'no'}<p>Nobody has seen it. Please call a number now.</p>
        {:else}<p>Nobody has seen it. Please call a number now. If you stay signed in, it can still go when there is signal. If you log out, it will not be sent.</p>{/if}
      </div>
      <ul>{#each crisisLines.filter((l) => l.href.startsWith('tel:')).slice(0, 3) as l (l.href)}<li><a href={l.href}>{l.name}: {l.number}</a></li>{/each}</ul>
    </div>
    {#if !busy || help === 'trying'}<button class="lk-btn wide" onclick={stay}>Stay signed in</button>{/if}
    {#if help !== 'trying'}<button class="lk-btn wide ghost" aria-disabled={busy} data-action="logOutNow" onclick={go}>{busy ? 'One moment…' : help === 'waits' ? 'Log out: my request will not be sent' : 'Log out'}</button>{/if}
  {:else}
    <div>
      <h1 tabindex="-1" bind:this={head}>Log out of this phone?</h1>
      <div role="status">
        {#if g === undefined}<p>Looking at what is kept here…</p>
        {:else if g === null}<p class="only">Your journal and goals are only on this phone. If you have any, logging out deletes them for good.</p>
        {:else if mine}<p class="only">You have {mine} on this phone and nowhere else. Logging out deletes {g.journal + g.goals === 1 ? 'it' : 'them'} for good.</p>{/if}
        {#if g?.asked}<p class="only">Your request for a person has not gone yet. Nobody has seen it. Please use a number now.</p>{/if}
        {#if g?.unsent}<p class="only">{n(g.unsent, "thing hasn't", "things haven't")} been sent yet. Logging out deletes {g.unsent === 1 ? 'it' : 'them'}. Wait for signal if you can.</p>{/if}
      </div>
      <p>Everything else MCSA kept on this phone for you goes too, like finished lessons, your week in check-ins and words you haven't shared yet. Settings on this phone, like dark mode, start again for anyone who uses it. The help numbers stay. Your account and what you already sent are safe: sign in again any time.</p>
      {#if g === null || g?.journal}<p><a class="keep" href="/journal">Open my journal to save a copy first</a></p>{/if}
    </div>
    {#if !busy}<button class="lk-btn wide" onclick={stay}>Stay</button>{/if}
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
  ul { list-style: none; margin: 14px 0 0; padding: 0; }
  li a { display: flex; align-items: center; min-height: 48px; color: inherit; font-weight: 700; }
  .keep { text-decoration: underline; min-height: 48px; display: inline-flex; align-items: center; color: inherit; font-weight: 700; }
</style>
