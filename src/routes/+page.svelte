<script lang="ts">
  // A0 Landing — copy verbatim from docs/extracted/screens/A0-landing.html and lang.json.
  // Cached, data-light, no account, no personal data (NODE A1).
</script>

<svelte:head><title>Men's Conference SA</title></svelte:head>

<div class="landing">
  <p class="eyebrow">Men's Conference · South Africa</p>
  <h1>Majita. Real talk. Real backup.</h1>
  <p class="tag">You're not carrying this alone, mfethu.</p>

  <a class="enter" href="/home">Take me to majita</a>
  <a class="need" href="/crisis">I need help now</a>

  <p class="note">Help is always one tap away — no account needed.</p>
  <p class="demo">Demo data — prototype build. Nothing here is a real person.</p>
</div>

<style>
  .landing {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 12vh;
  }
  .eyebrow {
    color: var(--line);
    font-size: 13px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin: 0;
  }
  h1 {
    font-size: 32px;
    line-height: 1.1;
    letter-spacing: -0.5px;
    margin: 0;
  }
  .tag {
    color: var(--muted);
    margin: 0 0 18px;
  }
  .enter,
  .need {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 52px;
    border-radius: 14px;
    font-weight: 700;
    text-decoration: none;
  }
  .enter {
    background: var(--ink);
    color: var(--white);
  }
  .need {
    border: 1.5px solid var(--ink);
    color: var(--ink);
    background: var(--white);
  }
  .note {
    color: var(--muted);
    font-size: 13.5px;
  }
  .demo {
    color: var(--line);
    font-size: 12px;
    border: 1px dashed var(--wash);
    border-radius: 10px;
    padding: 8px 10px;
  }
</style>
