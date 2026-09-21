<script lang="ts">
  // A0 Landing — structure, sizes and copy from docs/extracted/screens/A0-landing.html
  // and docs/extracted/lang.json. In the mock-up the landing's "I need help now" is
  // goHelp: STRAIGHT to the numbers (1 tap), not via A7.
  // Deferred, flagged in the ledger: the avatar wall (10 PNGs ≈ 500 KB — too heavy for
  // a data-light first paint until the art is resized).
  let { data } = $props();
</script>

<svelte:head><title>Men's Conference SA</title></svelte:head>

<div class="landing">
  <div class="brand">
    <svg width="30" height="34" viewBox="0 0 30 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
      <path d="M15 2l12 4v10c0 8-5.5 13.5-12 16C8.5 29.5 3 24 3 16V6z" />
      <path d="M15 9v14M9.5 14.5h11" stroke-linecap="round" />
    </svg>
    <div class="name">Men's Conference<br />South Africa</div>
  </div>

  <div class="pitch">
    <h1>{data.t.headline}</h1>
    <p class="tag">{data.t.tag}</p>
  </div>

  <div class="actions">
    <a class="enter" href="/home">{data.t.enter}</a>
    <a class="need" href="/help" data-sveltekit-reload>{data.t.need}</a>

    <nav class="langs" aria-label="Language">
      {#each data.langs as l (l.id)}
        <a href="?lang={l.id}" class:active={l.active} aria-current={l.active ? 'true' : undefined} data-sveltekit-noscroll>
          <span>{l.label}</span>
        </a>
      {/each}
    </nav>

    <p class="note">Help is always one tap away — no account needed.</p>
    <p class="demo">Demo data — prototype build. Nothing here is a real person.</p>
  </div>
</div>

<style>
  .landing {
    display: flex;
    flex-direction: column;
    min-height: calc(100dvh - 90px);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 6px 0;
    color: var(--ink);
  }
  .name {
    font-size: 12px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    font-weight: 700;
    line-height: 1.2;
  }
  .pitch {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 10px;
    padding: 22px 12px 0;
  }
  h1 {
    font-size: 30px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
    margin: 0;
    text-wrap: pretty;
  }
  .tag {
    font-size: 17px;
    color: var(--muted);
    margin: 0;
    text-wrap: pretty;
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 6px 24px;
  }
  .enter,
  .need {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    text-decoration: none;
  }
  .enter {
    height: 54px;
    background: var(--ink);
    color: var(--white);
    font-size: 17px;
    font-weight: 600;
  }
  .need {
    height: 48px;
    border: 1.5px solid var(--ink);
    color: var(--ink);
    font-size: 16px;
    font-weight: 500;
  }
  .langs {
    display: flex;
    justify-content: center;
    gap: 4px;
    margin-top: 6px;
  }
  /* 48dp touch target around a 30px visual pill (mock-up look, §9 floor) */
  .langs a {
    display: flex;
    align-items: center;
    min-height: 48px;
    text-decoration: none;
  }
  .langs a span {
    display: flex;
    align-items: center;
    height: 30px;
    padding: 0 12px;
    border-radius: 15px;
    border: 1px solid var(--wash);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
  }
  .langs a.active span {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--white);
  }
  .note {
    text-align: center;
    font-size: 12px;
    color: var(--muted);
    margin: 2px 0 0;
  }
  .demo {
    color: var(--line);
    font-size: 12px;
    border: 1px dashed var(--wash);
    border-radius: 10px;
    padding: 8px 10px;
    margin: 6px 0 0;
  }
</style>
