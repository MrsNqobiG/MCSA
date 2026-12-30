<!-- BM-26 Awards, in his profile (F47). His alone: the awards his crews gave him, month by month. No total, no place, no winner,
     and nothing leaves without his tap (operator, 29 Oct). ⟦COPY-UNREVIEWED⟧
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read } from '$lib/recovered-client';
  import { shareAward } from '$lib/share-award';
  import type { MyAward } from '$lib/server/crew-huddles';

  let got = $state<'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'>('loading');
  let awards = $state<MyAward[]>([]), inCrew = $state(false), shared = $state(''), said = $state('');
  const key = (a: MyAward) => a.crewId + a.month;
  const month = (m: string) => new Date(m + 'T12:00:00Z').toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' });
  async function load() {
    got = 'loading';
    const r = await read(fetch, '/api/me/awards');
    if (r.state === 'ok') { awards = r.body.awards as MyAward[]; inCrew = r.body.inCrew === true; }
    got = r.state;
  }
  async function share(a: MyAward) { const k = shared = key(a); said = ''; const now = await shareAward(a.name); if (shared === k) said = now; } // a later tap has its own answer
  onMount(() => { void load(); });
</script>

<svelte:head><title>My awards · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="BM-26" data-state={got}>
    <h1>My awards</h1>
    <p class="lede">What your crews gave you. Only you see this list.</p>
    {#if got !== 'ok'}<PageState state={got} what="your awards" retry={load}/>
    {:else if awards.length}
      <ul>
        {#each awards as a (key(a))}
          <li><p class="small">{month(a.month)} · <a href="/crews/{a.crewId}">{a.crew}</a></p><p class="name">{a.name}</p>
            <button type="button" class="lk-btn sm ghost" aria-label="Share {a.name}, {month(a.month)}, {a.crew}" onclick={() => share(a)}>Share</button>
            <p class="small" role="status">{shared === key(a) ? said : ''}</p></li>
        {/each}
      </ul>
      <p class="small">Turning awards off in a crew, or leaving it, takes its awards off this list.</p>
    {:else if inCrew}
      <p>No awards to show. When awards are running in a crew, the men who take part get one each month. Your crew's awards page says where yours stands.</p>
      <a class="lk-btn wide" href="/crews">Open my crews</a>
    {:else}
      <p>No awards to show. They come from a crew: when awards are running there, the men who take part get one each month.</p>
      <a class="lk-btn wide" href="/crews">Find a crew</a>
    {/if}
    <!-- F78: not drawn while his awards load. They sat under the "loading" line and jumped down when the list came, so a tap aimed at one landed on plain text. -->
    {#if got !== 'loading'}
      <a class="quiet" href="/profile/awards/vote">Course awards: vote and results</a>
      <a class="quiet" href="/grootman/awards">Grootman awards</a>
      <a class="quiet" href="/profile/milestones">My milestones</a>
      <a class="quiet" href="/?screen=profile" data-sveltekit-reload>Back to my profile</a>
    {/if}
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .name { font: 500 calc(34px * var(--lk-a)) / 1.1 var(--lk-display); }
  .small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .small a, .quiet { color: var(--t-text); font-weight: 700; text-decoration: underline; display: inline-flex; align-items: center; min-height: 48px; }
  .quiet { align-self: flex-start; font-size: calc(14px * var(--lk-a)); }
</style>
