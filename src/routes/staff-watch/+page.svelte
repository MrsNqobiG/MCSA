<!-- MD-21 "What the system watches" (L1149): for all staff, read-only, open on the page. The limits come from the settings. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>What the system watches · Staff</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-21">
    <h1>What the system watches</h1>
    <p>For everyone on the team. It counts what staff do in the app, to keep men's private words safe. It doesn't read your messages or judge how you work.</p>
    <section>
      <h2>What can pause your access</h2>
      <p>These are fixed limits, and they act by themselves.</p>
      <dl>{#each data.acts as r (r.what)}<div><dt>{r.what}</dt><dd><b>{r.limit}</b></dd><dd>{r.then}</dd></div>{/each}</dl>
    </section>
    <section>
      <h2>What an administrator may look at</h2>
      <p>These pause nothing. They leave a mark, and an administrator decides what it means. A busy day can cause one.</p>
      <dl>{#each data.marks as r (r.what)}<div><dt>{r.what}</dt><dd>{r.limit}</dd></div>{/each}</dl>
    </section>
    <section>
      <h2>Good to know</h2>
      <p>None of this ever stops a man from getting help.</p>
      <p>Men's own sign-ins and data copies aren't watched this way.</p>
      <p>These limits are first proposals. Nobody outside the team has checked them yet.</p>
    </section>
    <p><a class="back" href="/staff-record" data-sveltekit-reload>What it recorded about me</a></p>
  </main>
</LookPage>

<style>
  p, dl, dd { margin: 0; }
  section { display: flex; flex-direction: column; gap: 8px; margin-top: 18px; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  dl div { display: grid; gap: 4px; padding: 14px 0; border-top: 1px solid var(--lk-hair); }
  dt { font-weight: 700; }
  dd { color: var(--t-muted); }
  dd b { color: var(--t-text); font-weight: 600; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
