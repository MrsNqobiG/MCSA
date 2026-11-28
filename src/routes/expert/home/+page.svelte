<script lang="ts">
  // L435 — professional home. Website look (generated --w-*/--t-* tokens, three fonts, .pro- prefixes; .lk- on the final
  // merge). Help first. Counts only; every claim, view and on-call change happens on /expert, which this page links to.
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const e = $derived(data.expert);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
</script>

<svelte:head><title>Your shift · Men's Conference SA</title></svelte:head>

<HelpLink />

<div class="phone page">
<main class="pro">
  <p class="pro-eyebrow">Professional</p>
  <h1 class="pro-h1">{data.handle}</h1>
  <p class="pro-lede">{e?.onCall ? 'You are on call.' : 'You are not on call.'} Verified by a person.</p>

  <section aria-labelledby="pro-now">
    <h2 id="pro-now" class="pro-lab">Now</h2>
    <ul class="pro-rows">
      <li><a class="pro-row" href="/expert" data-sveltekit-reload>
        <span class="pro-tx"><b>{e && e.tier1Open ? plural(e.tier1Open, 'man is', 'men are') + ' waiting at Tier 1' : 'Nobody is waiting at Tier 1'}</b>
          <span>The first expert to claim a request takes it. Open the queue.</span></span>
        <svg class="pro-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </a></li>
      <li><a class="pro-row" href="/expert" data-sveltekit-reload>
        <span class="pro-tx"><b>{e && e.mineClaimed ? plural(e.mineClaimed, 'request', 'requests') + ' you are holding' : 'You are holding no requests'}</b>
          <span>Keep in contact, or hand back. On the queue page.</span></span>
        <svg class="pro-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </a></li>
      <li><a class="pro-row" href="/expert" data-sveltekit-reload>
        <span class="pro-tx"><b>{e?.onCall ? 'On call' : 'Not on call'}</b><span>Change it on the queue page.</span></span>
        <svg class="pro-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </a></li>
      {#if data.review}
        <li><a class="pro-row" href="/review" data-sveltekit-reload>
          <span class="pro-tx"><b>{data.review.open ? plural(data.review.open, 'post needs', 'posts need') + ' a person to read' : 'No posts waiting for a person'}</b>
            <span>The word list only sorts. A person decides.</span></span>
          <svg class="pro-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>
      {/if}
    </ul>
  </section>

  <section aria-labelledby="pro-sessions">
    <h2 id="pro-sessions" class="pro-lab">Your sessions</h2>
    {#if data.requested}
      <p class="pro-note"><a href="/expert" data-sveltekit-reload>{plural(data.requested, 'session request is', 'session requests are')} waiting for your answer.</a></p>
    {/if}
    {#if data.sessions.length === 0}
      <p class="pro-empty">No confirmed sessions. When a man books and you confirm, it shows here.</p>
    {:else}
      <ul class="pro-rows">
        {#each data.sessions as s (s.id)}
          <li class="pro-row pro-static">
            <span class="pro-tx"><b>{s.day} {s.time} · {s.mode} with {s.member}</b><span>Confirmed</span></span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</main>
</div>

<style>
  .page { min-height: 100vh; background: var(--w-ink); }
  .pro { max-width: 640px; margin: 0 auto; padding: 8px 18px 48px; font-family: 'DM Sans', system-ui, sans-serif; color: var(--w-paper); }
  .pro-eyebrow { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 12px; color: var(--w-ember-text); margin: 18px 0 0; }
  .pro-h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 40px; line-height: 1; margin: 0.12em 0 0; overflow-wrap: anywhere; }
  .pro-lede { color: var(--w-sand); font-size: 15px; margin: 0.5em 0 0; }
  .pro-lab { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 11px; color: var(--w-muted); font-weight: 700; margin: 30px 0 2px; }
  .pro-rows { list-style: none; padding: 0; margin: 0; }
  .pro-row { display: flex; align-items: center; gap: 14px; padding: 16px 2px; border-bottom: 1px solid var(--t-line); text-decoration: none; color: inherit; min-height: 48px; }
  .pro-tx { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .pro-tx b { display: block; font-size: 16px; color: var(--w-paper); }
  .pro-tx span { display: block; font-size: 14px; color: var(--w-sand); margin-top: 2px; }
  .pro-chev { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--w-muted); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  a.pro-row:hover { background: var(--w-ink-2); }
  a.pro-row:focus-visible, .pro-note a:focus-visible { outline: 2.5px solid var(--w-ember); outline-offset: -2px; }
  .pro-note { margin: 8px 0; }
  .pro-note a { color: var(--w-glow); display: inline-flex; min-height: 48px; align-items: center; }
  .pro-empty { color: var(--w-sand); font-size: 15px; margin-top: 10px; }
</style>
