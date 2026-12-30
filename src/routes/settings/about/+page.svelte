<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N41 About and legal [B]. Reviewed 19 Dec 2026 from a Gemini draft (batch 11): plain words, no kasi voice (a legal
     surface). Every fact comes from config/settings-account.v0.json, where unsourced facts are marked NEEDS-SOURCE.
     Links go only to screens that exist: the help numbers, the privacy notice (A2) and the privacy centre (S2). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import cfg from '../../../../config/settings-account.v0.json';

  const copy = cfg.n41;
</script>

<svelte:head><title>{copy.title} · Settings</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="about-legal lk-open" data-screen-code="N41">
    <h1>{copy.title}</h1>
    <p class="meta">{copy.appVersion}</p>

    <section class="panel" aria-labelledby="n41-who-h">
      <h2 id="n41-who-h">Who runs MCSA</h2>
      <p class="meta">{copy.companyDetails}</p>
      <p class="body">{copy.ageLine}</p>
      <p class="body">{copy.dataNotSoldLine}</p>
    </section>

    <section class="panel" aria-labelledby="n41-safety-h">
      <h2 id="n41-safety-h">Safety</h2>
      <p class="body"><strong>{copy.notEmergencyLine}</strong></p>
      <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
      <p class="meta">{copy.clinicalStatusLine}</p>
      <p class="meta">{copy.demoModeLine}</p>
    </section>

    <section class="panel" aria-labelledby="n41-legal-h">
      <h2 id="n41-legal-h">Privacy and your rights</h2>
      <p class="meta">{copy.infoOfficerLine}</p>
      <div class="links">
        <a class="inline-link" href="/?screen=popia">Privacy notice</a>
        <a class="inline-link" href="/?screen=privacy">Privacy centre</a>
        <a class="inline-link" href="/privacy/access">Who has seen your record</a>
        <a class="inline-link" href="/numbers">How our numbers are made</a>
        <a class="inline-link" href="/transparency">What we made public</a>
      </div>
    </section>

    <section class="panel" aria-labelledby="n41-how-h">
      <h2 id="n41-how-h">How MCSA works</h2>
      <div class="links">
        <a class="inline-link" href="/public/faq" data-faq-link>Common questions</a>
        <a class="inline-link" href="/public/guidelines">House rules</a>
        <a class="inline-link" href="/public/glossary">What the words mean</a>
        <a class="inline-link" href="/demo" data-sveltekit-reload>Pages to try (demos)</a>
      </div>
    </section>

    <p><a class="inline-link" href="/settings/contact">Contact us</a></p>
    <p><a class="inline-link" href="/?screen=settings">Back to Settings</a></p>
    <p><a class="back" href="/demo" data-sveltekit-reload>Pages to try (demos)</a></p>
</main>
</LookPage>

<style>
  .about-legal { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { display: flex; flex-direction: column; gap: 4px; }
  .inline-link, .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
  .help-out { margin: 0; }
</style>
