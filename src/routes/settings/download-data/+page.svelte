<!-- N35 Download my data [B]. Reviewed 19 Dec 2026 from a Gemini draft (batch 11). Calls the EXISTING s23 export
     (/api/me/export, rights.ts exportData: signed-in only, 5 an hour). The server asks for his passphrase first (SG3, confirm.ts), so
     this page sends it, as the Privacy centre does (G47). The button is disabled until the
     page's code runs (early-tap guard). Every call has a timeout and a plain error. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import cfg from '../../../../config/settings-account.v0.json';

  const copy = cfg.n35;
  let mounted = $state(false);
  let busy = $state(false);
  let passphrase = $state('');
  let errorText = $state('');
  let statusLine = $state('');
  let signedOut = $state(false);

  onMount(() => { mounted = true; });

  const REFUSED: Record<string, string> = {
    passphrase_needed: 'Type your passphrase first. Nothing was downloaded.',
    passphrase_wrong: 'That passphrase is not right. Nothing was downloaded.'
  };

  async function download(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    errorText = '';
    statusLine = '';
    signedOut = false;
    busy = true;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch('/api/me/export', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passphrase }), signal: ctrl.signal, credentials: 'same-origin' });
      if (res.status === 401) { signedOut = true; return; }
      if (res.status === 429) { errorText = 'Too many tries, or 5 downloads this hour. Wait a while, then try again.'; return; }
      if (res.status === 403) { errorText = REFUSED[(await res.json().catch(() => null))?.reason] ?? 'That did not work. Nothing was downloaded.'; return; }
      if (!res.ok) { errorText = 'Could not prepare your file. Nothing was downloaded. Try again shortly.'; return; }
      const blob = await res.blob();
      passphrase = '';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mcsa-my-data.json';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      statusLine = 'Your file should download now: mcsa-my-data.json. It stays on this phone after you log out.';
    } catch {
      errorText = 'Could not reach MCSA. Nothing was downloaded. The help numbers still work without signal.';
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  }
</script>

<svelte:head><title>{copy.title} · Privacy</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="dl-data" data-screen-code="N35">
    <h1>{copy.title}</h1>
    <p class="warn-box" role="note" data-shared-phone-warning="true"><strong>{copy.warning}</strong></p>

    <section class="panel" aria-labelledby="n35-inc-h">
      <h2 id="n35-inc-h">What is in the file</h2>
      <p class="body">{copy.what}</p>
      <p class="meta">{copy.limit}</p>
    </section>

    <form class="lk-form" onsubmit={download} novalidate>
      <Field bind:value={passphrase} label="Your passphrase, so we know it's you" name="passphrase" type="password" autocomplete="current-password" maxlength={200} />
      <button type="submit" class="lk-btn wide" data-action="n35.download" disabled={!mounted || busy} aria-busy={busy}>
        {busy ? 'Preparing your file…' : copy.downloadLabel}
      </button>
    </form>

    {#if signedOut}
      <p class="status" role="status">Sign in first to download your data. <a href="/signin">Sign in</a></p>
    {/if}
    {#if errorText}
      <p class="err" role="alert">{errorText}</p>
    {/if}
    {#if statusLine}
      <p class="status" role="status">{statusLine}</p>
    {/if}

    <p><a class="back" href="/?screen=privacy">Back to the privacy centre</a></p>
  </main>
</LookPage>

<style>
  .dl-data { display: flex; flex-direction: column; gap: var(--rel-md); }
  .warn-box { margin: 0; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .err { margin: 0; padding: 10px 12px; background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .status { margin: 0; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .status a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
