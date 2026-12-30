<!-- N35 Download my data [B]. The s23 export (rights.ts exportData: signed-in only, 5 an hour). The server asks for his passphrase first
     (SG3, confirm.ts). What he types lives in this page only and is cleared as it is sent. Disabled until the page's code runs. -->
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
  let his = $state(''), again = false;
  let field = $state<HTMLInputElement>();
  const REFUSED: Record<string, string> = { // ⟦COPY-UNREVIEWED⟧
    passphrase_needed: 'Type your passphrase first. Nothing was downloaded.',
    passphrase_wrong: 'That passphrase is not right. Nothing was downloaded. Try again.',
    rate_limited: 'Too many tries. Nothing was downloaded. Wait a while, an hour at most, then try again.'
  };

  onMount(() => { mounted = true; });

  async function download(e?: SubmitEvent) {
    e?.preventDefault();
    if (busy) return;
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
      const res = await fetch('/api/me/export', { ...init, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passphrase }) });
      if (res.status === 401) { signedOut = true; return; }
      const reason = res.ok ? null : String((await res.json().catch(() => null))?.reason);
      if (reason && Object.hasOwn(REFUSED, reason)) { errorText = REFUSED[reason]; again = true; return; }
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
      statusLine = 'Your file should download now: mcsa-my-data.json. It stays on this phone after you log out.';
      const not = Number(res.headers.get('x-mcsa-not-opened'));
      const gone = Number(res.headers.get('x-mcsa-lost-for-good'));
      if (gone) statusLine += ` Entries that are lost for good: ${gone}. The fault is on our side. Asking again will not bring them back.`; // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
      if (not) statusLine += ` It is not complete. Entries that could not be opened now: ${not}. The fault is on our side. Download it again later, and before you delete your account.`; // L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
    } catch {
      errorText = 'Could not reach MCSA. Nothing was downloaded. The help numbers still work without signal.';
    } finally {
      clearTimeout(timer);
      busy = false;
      if (again) { again = false; await tick(); field?.focus(); }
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
      <label for="n35-pass">Type your passphrase, so we know it's you</label>
      <input id="n35-pass" type="password" autocomplete="current-password" maxlength="200" bind:value={his} bind:this={field} aria-invalid={errorText ? 'true' : undefined} />
      <button class="lk-btn wide" data-action="n35.download" disabled={!mounted} aria-disabled={busy} aria-busy={busy}>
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
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .err { margin: 0; padding: 10px 12px; background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .status { margin: 0; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .status a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; }
  input { min-height: 48px; padding: 12px 14px; border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; font-size: max(16px, calc(16px * var(--lk-a))); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
