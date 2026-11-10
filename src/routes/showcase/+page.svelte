<script lang="ts">
  // L422 — the showcase hub (demo builds only). One card per feature: what it does, Try it, which demo account, and an
  // honest status (WORKS only where a named test proves it). The help link comes first, as on every page.
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const count = (s: string) => data.groups.reduce((n: number, g: { cards: { status: string }[] }) => n + g.cards.filter((c) => c.status === s).length, 0);
</script>

<svelte:head><title>Showcase · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="sc">
  <p class="eyebrow">Demo build · synthetic data only</p>
  <h1>Everything we've built</h1>
  <p class="lede">Tap <b>Try it</b> to open the exact screen. Demo passphrases are in the accounts log on the laptop, never on this page.</p>
  <p class="totals">{count('WORKS')} work · {count('PARTLY')} partly · {count('ON THE FIRE')} still cooking</p>

  <nav aria-label="Groups" class="toc">
    {#each data.groups as g (g.id)}<a href="#{g.id}">{g.title}</a>{/each}
  </nav>

  {#each data.groups as g (g.id)}
    <section id={g.id} aria-labelledby="h-{g.id}">
      <h2 id="h-{g.id}">{g.title}</h2>
      <ul>
        {#each g.cards as c (c.title)}
          <li class="card">
            <p class="tag" data-status={c.status}>{c.status === 'ON THE FIRE' ? 'On the fire' : c.status === 'WORKS' ? 'Works' : 'Partly'}</p>
            <h3>{c.title}</h3>
            <p>{c.what}</p>
            {#if c.status === 'ON THE FIRE'}<p class="note">{data.statusWords['ON THE FIRE']}</p>{/if}
            <p class="meta"><span>Account:</span> {c.account}</p>
            <p class="meta"><span>Proof:</span> {c.test}</p>
            <a class="try" href={c.try} data-sveltekit-reload>Try it</a>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</main>

<style>
  :global(body:has(.sc)) { background: var(--w-ink, #0c0806); color: var(--w-paper, #f3eadf); }
  .sc { --w-ink: #0c0806; --w-ink-2: #140e0a; --w-ink-3: #1d1510; --w-paper: #f3eadf; --w-sand: #d8c8b4; --w-muted: #a8988a; --w-ember: #a6724e; --w-on-ember: #0c0806; --w-ember-text: #cf9c74;
    max-width: 640px; margin: 0 auto; padding: 16px 16px 48px; font-family: 'DM Sans', system-ui, sans-serif; color: var(--w-paper); }
  .eyebrow, .tag, .try, .toc a { font-family: 'Montserrat', 'DM Sans', sans-serif; text-transform: uppercase; letter-spacing: 0.14em; font-size: 12px; }
  .eyebrow { color: var(--w-ember-text); margin: 8px 0 0; }
  h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 34px; line-height: 1.05; margin: 0.236em 0 0.382em; }
  h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 26px; margin: 1.618em 0 0.382em; }
  h3 { font-size: 17px; margin: 0.236em 0; }
  .lede, .totals { color: var(--w-sand); }
  .totals { font-weight: 700; }
  .toc { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .toc a { color: var(--w-paper); background: var(--w-ink-3); border-radius: 3px; padding: 0 12px; min-height: 48px; display: inline-flex; align-items: center; text-decoration: none; font-size: 11px; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  .card { background: var(--w-ink-2); border-radius: 16px; padding: 1.618em; }
  .card p { margin: 0.236em 0; }
  .meta { color: var(--w-muted); font-size: 14px; }
  .meta span { color: var(--w-sand); font-weight: 600; }
  .note { color: var(--w-sand); font-size: 14px; }
  .tag { display: inline-block; border-radius: 3px; padding: 4px 8px; background: var(--w-ink-3); color: var(--w-ember-text); }
  .tag[data-status='WORKS'] { background: var(--w-ember); color: var(--w-on-ember); }
  .try { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 22px; margin-top: 0.618em; border-radius: 3px; background: var(--w-ember); color: var(--w-on-ember); text-decoration: none; font-weight: 700; }
</style>
