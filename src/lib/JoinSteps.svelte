<svelte:options css="injected" />
<!-- N2 and N3 (L1107): his handle and passphrase, then his five recovery codes. The words and the order are the app's
     own; what he typed and the codes live in MockupApp, which keeps them through Help and Back. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import '$lib/look/look.css';
  import ReadAloud from '$lib/ReadAloud.svelte';
  let { handle = $bindable(''), passphrase = $bindable(''), saved = $bindable(false), error, busy, codes, submit, finish }:
    { handle: string; passphrase: string; saved: boolean; error: string; busy: boolean; codes: string[] | null; submit: (e: SubmitEvent) => void; finish: () => void } = $props();

  let show = $state(false);
  let free = $state<{ name: string; is: boolean } | null>(null);
  let copied = $state('');
  const name = $derived(handle.trim());
  const good = $derived(/^[A-Za-z0-9_]{3,24}$/.test(name));
  $effect(() => {
    const asked = name;
    if (!good || codes) return;
    const stop = new AbortController();
    const t = setTimeout(async () => {
      const r = await fetch('/api/auth/handle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: asked }), signal: AbortSignal.any?.([stop.signal, AbortSignal.timeout(6000)]) ?? stop.signal })
        .then((x) => x.json()).catch(() => null);
      if (!stop.signal.aborted && typeof r?.free === 'boolean') free = { name: asked, is: r.free };
    }, 600); // when he stops typing, not at every letter
    return () => { clearTimeout(t); stop.abort(); };
  });
  const aboutName = $derived(
    !name ? '' : !good ? 'Use 3 to 24 letters, numbers or underscores. No spaces.'
    : free?.name !== name ? '' : free.is ? `@${name} is free.` : `@${name} is taken. Try another one.`);
  const left = $derived(8 - passphrase.length);
  const aboutPass = $derived(
    !passphrase ? 'At least 8 characters. A few words works well.'
    : left > 0 ? `${left} more ${left === 1 ? 'character' : 'characters'}.`
    : passphrase.length < 14 ? 'Long enough. Another word makes it stronger.' : 'Good and long.');

  async function copyAll() {
    try { await navigator.clipboard.writeText((codes ?? []).join('\n')); copied = 'Copied. Paste them somewhere only you can open.'; }
    catch { copied = "Your phone didn't let us copy. Take a screenshot or write them down."; }
  }
  const spoken = $derived((codes ?? []).map((c, i) => `Code ${i + 1}. ${c.split('').map((x) => (x === '-' ? ',' : x)).join(' ')}.`));
</script>

{#if !codes}
  <form class="panel lk" onsubmit={submit} data-host-screen="join">
    <div class="head">
      <h1>Pick your handle.</h1>
      <p>This is your name in the rooms. Not your real one — no phone, no email.</p>
    </div>
    <label>Handle
      <input name="handle" bind:value={handle} autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="24" required aria-describedby="join-name" />
    </label>
    <p class="hint" id="join-name" role="status">{aboutName}</p>
    <div class="field">
      <label for="join-pass">Passphrase</label>
      <span class="pass">
        <input id="join-pass" name="passphrase" type={show ? 'text' : 'password'} bind:value={passphrase} autocomplete="new-password" autocapitalize="off" spellcheck="false" minlength="8" required aria-describedby="join-strong" />
        <button type="button" class="show" aria-pressed={show} onclick={() => (show = !show)}>{show ? 'Hide' : 'Show'}<span class="sr"> passphrase</span></button>
      </span>
      <p class="hint" id="join-strong">{aboutPass}</p>
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="foot">
      <button class="primary lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Create my handle'}</button>
      <a class="quiet" href="/signin">Already have a handle? Sign in</a>
    </div>
  </form>
{:else}
  <div class="panel lk" data-host-screen="codes">
    <div class="head">
      <h1>Keep these safe.</h1>
      <p>Forget your passphrase and any one of these gets you back in — once each. We can't reset it for you, because we don't know who you are. Screenshot them or write them down.</p>
    </div>
    <ol class="codes">
      {#each codes as c (c)}<li>{c}</li>{/each}
    </ol>
    <button type="button" class="lk-btn ghost wide" data-action="codes.copy" onclick={copyAll}>Copy all</button>
    <p class="hint" role="status">{copied}</p>
    <ReadAloud lines={spoken} label="Read my codes aloud" action="codes.readAloud" />
    <p class="hint">Anyone near you can hear them too.</p>
    <label class="check">
      <input type="checkbox" bind:checked={saved} />
      <span>I've saved my codes</span>
    </label>
    <div class="foot">
      <button class="primary lk-btn wide" disabled={!saved} onclick={finish}>Sharp. Let's set you up</button>
    </div>
  </div>
{/if}

<style>
  .panel { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; gap: 14px; padding: 66px 22px 44px; overflow-y: auto; background: var(--t-page); color: var(--t-text); }
  .head h1 { margin: 0 0 10px; font: 500 calc(38px * var(--lk-a)) / 1 var(--lk-display); letter-spacing: -0.01em; font-synthesis: none; }
  .head p { margin: 0; color: var(--t-muted); font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  label { display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  input:not([type='checkbox']) { width: 100%; min-height: 54px; padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--t-muted); color: var(--t-text); font: inherit; font-weight: 400; font-size: calc(17px * var(--lk-a)); }
  .pass { position: relative; display: block; }
  .pass input { padding-right: 84px !important; }
  .show { position: absolute; top: 3px; right: 3px; min-width: 72px; min-height: 48px; border: 0; background: transparent; color: var(--t-text); font: inherit; font-weight: 700; font-size: calc(14px * var(--lk-a)); text-decoration: underline; cursor: pointer; }
  .hint { margin: 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .hint:empty { display: none; }
  .error { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--t-text); font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .foot { margin-top: auto; padding-top: 8px; display: flex; flex-direction: column; gap: 10px; }
  .primary:disabled { background: var(--t-wash); color: var(--t-muted); box-shadow: none; }
  .quiet { min-height: 48px; display: flex; align-items: center; justify-content: center; color: var(--t-text); font-size: calc(15px * var(--lk-a)); }
  .codes { list-style: none; margin: 0; padding: 0 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .codes li { padding: 14px 0; font: 600 calc(17px * var(--lk-a)) / 1.3 ui-monospace, Menlo, monospace; letter-spacing: 0.04em; text-align: center; overflow-wrap: anywhere; user-select: all; }
  .codes li + li { border-top: 1px solid var(--lk-hair); }
  .check { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .check input { width: 24px; height: 24px; flex: none; accent-color: var(--w-ember); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
