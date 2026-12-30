<!-- MD-10 "Member actions" (L1154): what was decided before, and a warning. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const t = untrack(() => (form?.typed ?? {}) as Record<string, string>);
  let rule = $state(t.rule ?? ''), toHim = $state(t.toHim ?? ''), note = $state(t.note ?? ''); // bound: words typed before the page's script is ready are kept
  const did = (b: { kind: string; what: string }) => (b.kind === 'timeout' ? 'Posting paused' : `${b.kind === 'warning' ? 'Warned about' : 'Removed'} a ${b.what}`);
</script>

<svelte:head><title>One man and one report · Moderation</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-10">
    <h1>{data.handle}</h1>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    {#if data.kind === 'member'}<p>The report is about him, not about one post.</p>
    {:else if data.words}<blockquote class="lk-card words"><p class="small">The {data.kind} that was reported{data.room ? `, in ${data.room}` : ''}</p><p>{data.words}</p></blockquote>
    {:else}<p>What was reported is gone.</p>{/if}
    <section>
      <h2>What was decided before</h2>
      {#if data.before.length}<ul>{#each data.before as b (b.id)}
        <li><strong>{did(b)}{b.room ? ` in ${b.room}` : ''}</strong>
          <span>{b.at}. {b.reason}</span>
          {#if b.state === 'undone'}<span>Undone after a second look, so it doesn't count against him.</span>
          {:else if b.secondLook === 'waiting'}<span>He asked for a second look. Nobody has answered yet.</span>
          {:else if b.secondLook === 'kept'}<span>A second moderator kept it.</span>{/if}</li>{/each}</ul>
      {:else}<p>Nothing. This is the first time.</p>{/if}
    </section>
    {#if data.canWarn}
      <section>
        <h2>Warn him, and keep it up</h2>
        <p>He reads which rule it broke. His {data.kind} stays, and the report is closed. He can ask another moderator for a second look.</p>
        <form method="POST">
          <label for="rule">The rule it broke</label>
          <select id="rule" name="rule" required bind:value={rule}><option value="">Pick a rule</option>{#each data.rules as r (r.id)}<option value={r.id}>{r.label}</option>{/each}</select>
          <label for="tohim">A line to him (optional)</label>
          <input id="tohim" name="toHim" maxlength="300" bind:value={toHim} />
          {#if rule}<p class="reads"><span class="small">He will read</span><br />{data.rules.find((r) => r.id === rule)?.words} {toHim}</p>{/if}
          <label for="note">Your note for the team</label>
          <p class="small" id="note-help">He never sees this, or your name.</p>
          <input id="note" name="note" required maxlength="300" aria-describedby="note-help" bind:value={note} />
          <button class="lk-btn wide">Send the warning</button>
        </form>
      </section>
    {/if}
    <p class="small">To remove something or pause his posting, go back to the report. He can see in his own record that staff read this.</p>
    <p><a class="back" href="/moderate" data-sveltekit-reload>Reports</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  section { display: flex; flex-direction: column; gap: 10px; margin-top: 22px; }
  h1 { overflow-wrap: anywhere; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .words { margin: 14px 0 0; padding: 18px 20px; display: grid; gap: 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; gap: 4px; padding: 12px 0; border-top: 1px solid var(--lk-hair); }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; }
  input, select { width: 100%; box-sizing: border-box; min-height: 48px; font: inherit; }
  .reads { overflow-wrap: anywhere; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
