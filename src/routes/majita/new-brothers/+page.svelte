<!-- Batch 05 · N100 New majita strip / welcome cards [D].
     Built with LookPage and the kit (Toaster, toast, Icon).
     Zero counts shown; brothers tap "Welcome, mfethu" quietly (no rankings or tallies). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';

  const icon16 = { size: 16 };
  const newBrothers = [
    { id: 'nb-1', handle: 'Member011_demo', striving: 'Fatherhood & steady habits', joined: 'Today' },
    { id: 'nb-2', handle: 'Member012_demo', striving: 'Money & hustle', joined: 'Yesterday' },
    { id: 'nb-3', handle: 'Member013_demo', striving: 'Brotherhood & fitness', joined: '2 days ago' }
  ];

  let welcomed: Record<string, boolean> = $state({});

  function sayWelcome(id: string, handle: string) {
    welcomed = { ...welcomed, [id]: true };
    // Demo only (review 19 Dec): nothing is sent, so the words say so rather than claiming a welcome went out.
    toast(`Demo only: nothing was sent to @${handle}.`, { kind: 'info' });
  }
</script>

<svelte:head><title>New majita · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="new-bros" data-screen-code="N100">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>New majita</h1>
    <p class="lede">Brothers who chose to share their New Bruuuuu!! card. No counts, no rankings — just a warm welcome.</p>

    <ul class="list" aria-label="New brothers">
      {#each newBrothers as b (b.id)}
        <li class="panel highlight">
          <p class="who">@{b.handle} · {b.joined}</p>
          <p class="meta">Working towards: {b.striving}</p>
          <button
            type="button"
            class="lk-btn sm"
            data-action="n100.welcome"
            aria-pressed={!!welcomed[b.id]}
            onclick={() => sayWelcome(b.id, b.handle)}
          >
            <Icon name="handshake" {...icon16}/>
            <span>{welcomed[b.id] ? 'Welcomed (demo)' : 'Welcome, mfethu'}</span>
          </button>
        </li>
      {/each}
    </ul>

    <div class="acts">
      <a class="lk-btn ghost wide" href="/welcome/card">View or edit my welcome card</a>
      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    </div>
  </main>
</LookPage>
<Toaster/>

<style>
  .new-bros { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .who { margin: 0; font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  .meta { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .panel button { display: inline-flex; align-items: center; gap: 6px; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
