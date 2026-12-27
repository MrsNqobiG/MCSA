<script lang="ts">
  // L433 — Grootman home, website look (tokens + .gm- prefix; switched to .lk- on the final merge). Help first. His men
  // by handle only. The "worried he's not safe" card opens the help options — it never alerts a team about another man
  // (that would be new crisis behaviour with no consent basis; config.notBuilt lists it).
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Your men · Men's Conference SA</title></svelte:head>

<HelpLink />

<div class="phone page">
<main class="gm">
  <p class="gm-eyebrow">Grootman</p>
  <h1 class="gm-h1">Your men</h1>
  <p class="gm-lede">Walk beside them. You check in and co-sign goals. You never carry a crisis alone, and you never see a man's journal or his check-ins.</p>

  {#if data.men.length === 0}
    <p class="gm-empty">You're not set up as a grootman yet. A grootman mentors a small circle of men; the team sets that up. When you are, your men show here.</p>
  {:else}
    <ul class="gm-rows">
      {#each data.men as m (m.mentorshipId)}
        <li><a class="gm-row" href="/grootman/{m.mentorshipId}" data-sveltekit-reload>
          <span class="gm-tx">
            <b>{m.handle}</b>
            <span>{m.sharedGoals === 0 ? 'No goals shared yet' : `${m.sharedGoals} goal${m.sharedGoals === 1 ? '' : 's'} shared`}</span>
          </span>
          {#if m.toCosign > 0}<span class="gm-badge">{m.toCosign} to co-sign</span>{/if}
          <svg class="gm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>
      {/each}
    </ul>
  {/if}

  <aside class="gm-oncall" aria-labelledby="gm-oncall-t">
    <p id="gm-oncall-t" class="gm-oncall-title">{data.onCall.title}</p>
    <p class="gm-oncall-note">{data.onCall.note}</p>
    <a class="gm-oncall-go" href="/help" data-sveltekit-reload>{data.onCall.label}</a>
  </aside>

  <nav class="gm-links" aria-label="More for grootmen">
    <a href="/grootman/crews">Crews you guide</a>
    <a href="/grootman/tasks">Offer a task</a>
    <a href="/grootman/training">Training and rules</a>
    <a href="/grootman/support">Support for you</a>
    <a href="/grootman/demo" data-sveltekit-reload>More pages to try (demos)</a>
    <a href="/grootman/become">Become a grootman</a>
    <a href="/">Back to the app</a>
  </nav>
</main>
</div>

<style>
  .page { min-height: 100vh; background: var(--w-ink); }
  .gm { max-width: 640px; margin: 0 auto; padding: 8px 18px 48px; font-family: 'DM Sans', system-ui, sans-serif; color: var(--w-paper); }
  .gm-eyebrow { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 12px; color: var(--w-ember-text); margin: 18px 0 0; }
  .gm-h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 40px; line-height: 1; margin: 0.12em 0 0; }
  .gm-lede { color: var(--w-sand); font-size: 15px; line-height: 1.5; margin: 0.5em 0 0; }
  .gm-empty { color: var(--w-sand); font-size: 16px; line-height: 1.55; margin-top: 24px; }
  .gm-rows { list-style: none; padding: 0; margin: 22px 0 0; }
  .gm-row { display: flex; align-items: center; gap: 12px; padding: 16px 2px; border-bottom: 1px solid var(--t-line); text-decoration: none; color: inherit; min-height: 48px; }
  .gm-tx { flex: 1; min-width: 0; }
  .gm-tx b { display: block; font-size: 17px; color: var(--w-paper); }
  .gm-tx span { display: block; font-size: 14px; color: var(--w-sand); margin-top: 2px; }
  .gm-badge { font-family: 'Montserrat', sans-serif; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--w-ember-text); white-space: nowrap; }
  .gm-chev { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--w-muted); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .gm-row:hover { background: var(--w-ink-2); }
  .gm-row:focus-visible { outline: 2.5px solid var(--w-ember); outline-offset: -2px; }
  /* the always-present route to help: a prominent website-look card. The help content itself stays plain at /help. */
  .gm-oncall { margin-top: 30px; padding: 16px; border-radius: 3px; background: var(--w-ink-2); border: 1px solid var(--w-ember); }
  .gm-oncall-title { font-weight: 700; font-size: 17px; margin: 0; color: var(--w-paper); }
  .gm-oncall-note { font-size: 14px; line-height: 1.45; margin: 6px 0 12px; color: var(--w-sand); }
  .gm-oncall-go { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 3px; background: var(--w-ember); color: var(--w-on-ember); font-weight: 700; font-size: 15px; text-decoration: none; }
  .gm-links { margin-top: 24px; display: flex; flex-direction: column; align-items: flex-start; }
  .gm-links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--w-sand); }
</style>
