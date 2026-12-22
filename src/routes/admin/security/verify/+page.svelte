<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import { checkEvidenceInBrowser, type EvidenceResult } from '$lib/evidence-check.js';
  // L370: S6's checker on a screen. Staff surface, plain words. The file is read and checked here, in this browser only.
  let result = $state<EvidenceResult | null>(null);
  let problem = $state('');
  let busy = $state(false);
  let name = $state('');

  async function check(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    result = null; problem = ''; name = file?.name ?? '';
    if (!file) return;
    busy = true;
    try {
      let pack: unknown;
      try { pack = JSON.parse(await file.text()); } catch { problem = 'This file could not be read as an evidence file (it is not JSON).'; return; }
      result = await checkEvidenceInBrowser(pack, crypto.subtle);
    } catch {
      problem = 'The check could not run in this browser.';
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Check an evidence file</title></svelte:head>

<HelpLink />

<main class="native">
  <p><a href="/admin/security">Back to the security console</a></p>
  <h1>Check an evidence file</h1>
  <p class="lead">Choose an evidence file exported from the security console. It is checked here, in this browser. It is not sent anywhere.</p>
  <p class="note" role="note">The same check as <code>node tools/verify-evidence.mjs</code>. It shows that no entry was changed, reordered or removed between the first and the last, and that the file holds as many entries as it says. It cannot show entries cut from its start or end, or prove where the file came from: compare both ends with the live chain on <a href="/admin/chain">Check the chain</a>.</p>

  <label for="ev-file">Evidence file (.json)</label>
  <input id="ev-file" type="file" accept="application/json,.json" onchange={check} />

  <div aria-live="polite">
    {#if busy}<p role="status">Checking {name}…</p>{/if}
    {#if problem}<p class="err" role="alert">{problem}</p>{/if}
    {#if result}
      {#if result.ok}
        <p class="ok" role="status" data-testid="evidence-result">Verified: {result.checked} entries{result.truncated ? ' (partial: the app capped this export; later entries in the range are not in the file)' : ''}. No entry was changed or reordered, and none is missing between the first and the last.</p>
        <dl>
          <dt>First entry</dt><dd>chain position {result.first?.chainSeq}, hash <code class="hash">{result.first?.hash}</code></dd>
          <dt>Last entry</dt><dd>chain position {result.last?.chainSeq}, hash <code class="hash">{result.last?.hash}</code></dd>
        </dl>
      {:else if result.brokenAt == null}
        <p class="err" role="alert" data-testid="evidence-result">Not verified: {result.why}.</p>
      {:else}
        <p class="err" role="alert" data-testid="evidence-result">Broken at chain position {result.brokenAt}: {result.why}. {result.checked} entries were verified before it.</p>
      {/if}
    {/if}
  </div>
</main>

<style>
  #ev-file { box-sizing: border-box; width: 100%; min-width: 0; } /* WebKit gives a file input a fixed width: wider than a 320 px screen */
  .hash { overflow-wrap: anywhere; }
  dd { margin: 0 0 8px 0; }
</style>
