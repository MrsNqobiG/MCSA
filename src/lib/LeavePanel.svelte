<svelte:options css="injected" />
<!-- F36 (ST-23, N36): "Delete your data": his passphrase first (SG3), then still finding out, or done. Loaded when he asks. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { crisisLines } from './generated/crisis-lines';
  import type { Tried } from './log-out';
  let { now, line = '', busy, press, again, close, tryHelp }: { now: string; line?: string; busy: boolean; press: (passphrase: string) => void; again: () => void; close: () => void; tryHelp: () => Promise<Tried> } = $props();
  import { otherMenHere } from './private-wipe.js';
  const others = otherMenHere();
  let his = $state(''); // only ever here: it goes when it is sent, and with this panel when he closes it or opens Help
  let field = $state<HTMLInputElement>(), head = $state<HTMLElement>();
  // F276 (operator, 1 Dec: "No, deletion waits"): a request for a person that has not gone holds the deletion until it was sent or refused
  let asked = $state<'' | 'trying' | Exclude<Tried, 'none'>>(''), looking = $state(false), here = true;
  $effect(() => () => { here = false; });
  $effect(() => { void now; void asked; head?.focus(); }); // the button he pressed is gone, and the words changed
  $effect(() => { if (line) field?.focus(); });
  const go = () => { const p = his; his = ''; asked = ''; press(p); };
  async function send(e?: SubmitEvent) {
    e?.preventDefault(); if (busy || looking) return;
    looking = true;
    const look = setTimeout(() => { asked = 'trying'; }, 300); // most men have nothing waiting: no flash
    const r = await tryHelp().catch((): Tried => 'ask');
    clearTimeout(look); looking = false;
    if (!here || now !== 'confirm') return;
    if (r === 'none') go(); else asked = r;
  }
</script>

{#if now === 'confirm' && asked}
  <!-- F276 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Plain on purpose: he asked for a person. It says only what MCSA has answered. -->
  <div class="lk leave">
    <div>
      <h1 tabindex="-1" bind:this={head}>{asked === 'sent' || asked === 'alone' ? 'Your request reached the on-call team' : asked === 'trying' ? 'Your request for a person has not gone yet' : asked === 'no' ? 'Your request did not reach the on-call team' : asked === 'ask' ? 'Did you ask for help in the last few minutes?' : 'Your request has not gone'}</h1>
      <div role="status">
        {#if asked === 'trying'}<p>Trying once more. This takes 15 seconds at most. You can call now.</p>
        {:else if asked === 'sent'}<p>Nothing is deleted yet. If they write back, you can only read it while you have your account.</p>
        {:else if asked === 'alone'}<p>It went without your name. They cannot reply to you in the app. Please call a number now. Nothing is deleted yet.</p>
        {:else if asked === 'ask'}<p>This phone cannot say if a request of yours is still waiting. If you asked, please call a number now. Nothing is deleted yet.</p>
        {:else if asked === 'no'}<p>Nobody has seen it. Please call a number now. Nothing is deleted yet.</p>
        {:else}<p>We cannot say that anybody has seen it. Please call a number now. Deleting your account waits until your request has gone.</p>{/if}
      </div>
      <ul>{#each crisisLines.filter((l) => l.href.startsWith('tel:')).slice(0, 3) as l (l.href)}<li><a href={l.href}>{l.name}: {l.number}</a></li>{/each}</ul>
    </div>
    <button type="button" class="lk-btn wide" onclick={close}>Keep my account</button>
    {#if asked === 'waits'}<button type="button" class="lk-btn wide ghost" onclick={() => send()}>Try again</button>
    {:else if asked === 'ask'}<button type="button" class="lk-btn wide ghost" onclick={() => (asked = 'waits')}>Yes, I asked</button><button type="button" class="lk-btn wide ghost" onclick={go}>No, delete my account</button>
    {:else if asked !== 'trying'}<button type="button" class="lk-btn wide ghost" onclick={go}>Delete my account</button>{/if}
  </div>
{:else if now === 'confirm'}
  <form class="lk leave" onsubmit={send}>
    <div>
      <h1 tabindex="-1" bind:this={head}>Delete your data</h1>
      <p>Gone in 30 days. Help page still works after.</p>
      <p>You will be signed out now. Your handle, posts, check-ins and consent history are removed after the 30 days. What is only on this phone, like your journal and goals, goes now for good. Sign in again before then and you can cancel. After that it cannot be undone.</p>
      <label for="leave-pass">Your passphrase, so we know it's you</label>
      <input id="leave-pass" name="passphrase" type="password" autocomplete="current-password" maxlength="200" required bind:value={his} bind:this={field} aria-invalid={line ? 'true' : undefined} aria-describedby={line ? 'leave-line' : undefined} />
      {#if others}<p data-others><strong>Another man has signed in on this phone too. Any journal, goals and Plans he keeps here are deleted for good as well. His account is safe.</strong></p>{/if}
      {#if line}<p id="leave-line" role="alert"><strong>{line}</strong></p>{/if}
      <p>Lost it? <a href="/recover">Use a recovery code</a></p>
    </div>
    <button class="lk-btn wide primary" aria-disabled={busy || looking}>{busy || looking ? 'One moment…' : 'Delete everything'}</button>
    <button type="button" class="lk-btn wide ghost" onclick={close}>Keep my account</button>
  </form>
{:else}
<div class="lk leave">
  <div>
    {#if now === 'checking'}
      <h1 tabindex="-1" bind:this={head}>Checking if your delete went through</h1>
      <p>We have no clear answer yet. Check again when you have signal.</p>
    {:else}
      <h1 tabindex="-1" bind:this={head}>Done.</h1>
      <p>You're signed out and your data is set to be removed. The help page keeps working.</p>
    {/if}
  </div>
  {#if now === 'checking'}
    <button class="lk-btn wide" aria-disabled={busy} onclick={() => { if (!busy) again(); }}>{busy ? 'One moment…' : 'Check again'}</button>
    <button class="lk-btn wide ghost" onclick={close}>Close</button>
  {:else}<a class="lk-btn wide" href="/goodbye" data-sveltekit-reload>Go on</a>{/if}
</div>
{/if}

<style>
  .leave { display: flex; flex-direction: column; gap: 14px; flex: 1; position: static; overflow: visible; background: none; } /* the panel around it holds the edges */
  .leave > div { flex: 1; }
  h1 { font: 500 calc(38px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h1:focus { outline: none; }
  a:not(.lk-btn) { color: inherit; text-decoration: underline; display: inline-flex; align-items: center; min-height: 48px; }
  p { margin: 12px 0 0; line-height: 1.5; }
  ul { list-style: none; margin: 14px 0 0; padding: 0; }
  li a:not(.lk-btn) { font-weight: 700; text-decoration: none; }
  label { display: block; margin-top: 20px; font-weight: 700; }
  input { width: 100%; min-height: 48px; box-sizing: border-box; margin-top: 8px; padding: 12px 14px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; font-size: max(16px, calc(16px * var(--lk-a))); }
</style>
