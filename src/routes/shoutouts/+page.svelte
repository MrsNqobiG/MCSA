<!-- Batch 07 · N103 Shoutouts received [D].
     Built with LookPage and the kit (EmptyState, Toaster, toast).
     Private until he chooses where to show each shoutout; zero counts and zero rankings.
     Reviewed 19 Dec: demo only — the choice is not saved, and the words say so. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY, resolveShoutoutVisibility, type ShoutoutVisibility } from '$lib/crews-community.js';

  const copy = CREWS_COMMUNITY.n103;
  const emptyPreview = $derived(page.url.searchParams.get('empty') === '1');
  const items = $derived(emptyPreview ? [] : copy.demoShoutouts);
  const emptyProps = { icon: 'star', text: copy.emptyText };

  let visibilityById: Record<string, ShoutoutVisibility> = $state({});

  function currentVis(id: string): ShoutoutVisibility {
    return resolveShoutoutVisibility(visibilityById[id]).visibility;
  }

  function setVis(id: string, next: ShoutoutVisibility) {
    visibilityById = { ...visibilityById, [id]: next };
    const labels: Record<ShoutoutVisibility, string> = {
      private: 'keep it private',
      profile: 'show it on your profile',
      wins_wall: 'show it on the Wins wall'
    };
    toast(`Demo only: not saved. When connected, this will ${labels[next]}.`, { kind: 'info' });
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="shout-list" data-screen-code="N103" data-no-counts="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if items.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
      </section>
    {:else}
      <ul class="list" aria-label="Your shoutouts">
        {#each items as item (item.id)}
          {@const vis = currentVis(item.id)}
          <li class="panel highlight" data-shoutout-id={item.id} data-vis={vis}>
            <p class="who">From @{item.from} · {item.at}{#if item.reason} · {item.reason}{/if}</p>
            <p class="body">“{item.line}”</p>
            <div class="vis-row" role="group" aria-label="Where to show this shoutout">
              <button
                type="button"
                class="chip"
                aria-pressed={vis === 'private'}
                onclick={() => setVis(item.id, 'private')}
              >
                Keep private
              </button>
              <button
                type="button"
                class="chip"
                aria-pressed={vis === 'profile'}
                onclick={() => setVis(item.id, 'profile')}
              >
                Show on my profile
              </button>
              <button
                type="button"
                class="chip"
                aria-pressed={vis === 'wins_wall'}
                onclick={() => setVis(item.id, 'wins_wall')}
              >
                Show on the wins wall
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="acts">
      <a class="lk-btn ghost wide" href="/shoutouts/new">Send a shoutout to a brother</a>
      <a class="lk-btn ghost wide" href="/?screen=profile">Back to my profile</a>
    </div>
  </main>
</LookPage>
<Toaster/>

<style>
  .shout-list { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .vis-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
