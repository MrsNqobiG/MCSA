<!-- N35 Download my data [B]. The s23 export (rights.ts exportData: signed-in only, 5 an hour). F45: the server asks for his passphrase
     (SG3), so the field shows when it does; what he types lives in this page only and is cleared as it is sent. A server that does not
     ask yet answers POST with 405: then the older GET. Take that line out once SG3 is in. Disabled until the page's code runs. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import cfg from '../../../../config/settings-account.v0.json';

  const copy = cfg.n35;
  let mounted = $state(false);
  let busy = $state(false);
  let errorText = $state('');
  let statusLine = $state('');
  let signedOut = $state(false);
  let ask = $state(false), his = $state('');
  let field = $state<HTMLInputElement>();
  const REFUSED: Record<string, string> = { // ⟦COPY-UNREVIEWED⟧
    passphrase_needed: '',
    passphrase_wrong: 'That passphrase is not right. Nothing was downloaded. Try again.',
    rate_limited: 'Too many tries. Nothing was downloaded. Wait a while, an hour at most, then try again.'
  };

  onMount(() => { mounted = true; });

  async function download(e?: SubmitEvent) {
    e?.preventDefault();
    if (busy || (ask && !his)) return;
    const passphrase = his;
    his = '';
    errorText = '';
    statusLine = '';
    signedOut = false;
    busy = true;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const init = { signal: ctrl.signal, credentials: 'same-origin' } as const;
      let res = await fetch('/api/me/export', { ...init, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(passphrase ? { passphrase } : {}) });
      if (res.status === 405) res = await fetch('/api/me/export', init);
      if (res.status === 401) { signedOut = true; ask = false; return; }
      const reason = res.ok ? null : String((await res.json().catch(() => null))?.reason);
      if (reason && Object.hasOwn(REFUSED, reason)) { ask ||= reason !== 'rate_limited'; errorText = REFUSED[reason]; return; }
      if (!res.ok) { errorText = 'Could not prepare your file. Nothing was downloaded. Try again shortly.'; return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mcsa-my-data.json';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      ask = false;
      statusLine = 'Your file should download now: mcsa-my-data.json. It stays on this phone after you log out.';
    } catch {
      errorText = 'Could not reach MCSA. Nothing was downloaded. The help numbers still work without signal.';
    } finally {
      clearTimeout(timer);
      busy = false;
      if (ask) { await tick(); field?.focus(); }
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

    <form onsubmit={download}>
      {#if ask}
        <label for="n35-pass">Type your passphrase, so we know it's you</label>
        <input id="n35-pass" type="password" autocomplete="current-password" maxlength="200" bind:value={his} bind:this={field} aria-invalid={errorText ? 'true' : undefined} />
      {/if}
      <button class="lk-btn wide" data-action="n35.download" disabled={!mounted} aria-disabled={busy || (ask && !his)} aria-busy={busy}>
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
  .warn-box { margin: 0; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-wash); box-shadow: inset 3px 0 0 var(--w-ember); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .err { margin: 0; padding: 10px 12px; border-left: 3px solid var(--w-ember); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .status { margin: 0; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .status a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; }
  input { min-height: 48px; padding: 12px 14px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; font-size: max(16px, calc(16px * var(--lk-a))); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
