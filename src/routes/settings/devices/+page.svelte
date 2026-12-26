<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- F41 (N39) Devices and sessions. By sign-in time only: a session holds no device name (docs/plan/needs-crisis.md, F41). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read, send } from '$lib/recovered-client';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  type Row = { since: string; here: boolean };
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading'), rows = $state<Row[]>([]);
  let busy = $state(false), said = $state(''), bad = $state(false), line = $state<HTMLElement>(), top = $state<HTMLElement>();
  const others = $derived(rows.filter((r) => !r.here).length);
  async function load() {
    const r = await read(fetch, '/api/me/sessions');
    if (r.state === 'ok') { rows = r.body.sessions as Row[]; view = 'ok'; } else view = r.state === 'signed_out' ? 'signed_out' : 'error';
  }
  onMount(load);
  async function out() {
    if (busy) return;
    busy = true; said = '';
    const r = await send(fetch, 'DELETE', '/api/me/sessions');
    busy = false; bad = !r.ok;
    if (r.ok) { said = 'Done. You are signed in only here now.'; rows = rows.filter((x) => x.here); }
    else if (r.reason === 'signed_out') { view = 'signed_out'; setTimeout(() => top?.focus()); return; }
    else said = r.reason === 'offline' ? "Needs signal. MCSA didn't answer, so we can't say if the others are signed out. Press it again when you have signal." : r.reason === 'rate_limited' ? 'That was a lot at once. Try again later.' : 'That did not work. The others may still be signed in. Try again.';
    setTimeout(() => line?.focus()); // the button he pressed may be gone
  }
</script>

<svelte:head><title>Where you are signed in · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="devices lk-open" data-screen-code="N39" data-state={view}>
    <h1 tabindex="-1" bind:this={top}>Where you are signed in</h1>
    {#if view !== 'ok'}<PageState state={view} what="where you are signed in" retry={() => { view = 'loading'; void load(); }} />
    {:else}
      <ul>
        {#each rows as r (r.since + r.here)}
          <li><strong>{r.here ? 'This phone or browser' : 'Another phone or browser'}</strong><span class="lk-meta">Signed in {FMT_DATE_TIME.format(new Date(r.since))}</span></li>
        {/each}
      </ul>
      {#if others}
        <p>This signs you out on the {others === 1 ? 'other one' : `other ${others}`}. You stay signed in here.</p>
        <button class="lk-btn wide" aria-disabled={busy} onclick={out}>{busy ? 'One moment…' : 'Sign out everywhere else'}</button>
      {:else}<p>You are signed in only here.</p>{/if}
      <p class="said" class:bad role={bad ? 'alert' : 'status'} tabindex="-1" bind:this={line}>{said}</p>
      <h2>If you lost a phone</h2>
      <p>Sign it out here, then change your passphrase too: the browser on that phone may have saved it.</p>
      <p>Until that phone has signal and opens MCSA, it can still show your last inbox and any words that hadn't gone. Your journal and goals are kept only on that phone. We can't reach or delete them, so someone who can unlock it may still read them.</p>
      <p>We don't keep what kind of phone it is or where it is, so match them by the time you signed in. If one is not yours, do the same.</p>
      <p><a class="back" href="/recover">Change my passphrase with a recovery code</a></p>
    {/if}
    <p><a class="back" href="/?screen=settings" data-sveltekit-reload>Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .devices { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, h2 { margin: 0; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 4px; }
  .said:focus, h1:focus { outline: none; }
  .said.bad { font-weight: 700; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; font-weight: 700; }
</style>
