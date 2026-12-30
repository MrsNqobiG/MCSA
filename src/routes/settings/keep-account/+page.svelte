<!-- F34 (N36, the undo window): he asked for deletion and signed in again. The date is the server's, and nothing changes until he presses. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read, send } from '$lib/recovered-client';

  let view = $state<'loading' | 'ok' | 'safe' | 'kept' | 'late' | 'signed_out' | 'error'>('loading');
  let on = $state(''), due = $state(false), staff = $state(false), busy = $state(false), err = $state(''), off = $state(0);
  let head = $state<HTMLElement>();
  // F461: what stopped the moment he asked
  const TEAM = 'You came off call and off the duty plan when you asked to delete, and your coming sessions were called off.';
  const day = (iso: string) => new Date(iso.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });

  async function load() {
    view = 'loading';
    const r = await read(fetch, '/api/me/delete');
    if (r.state !== 'ok') { view = r.state === 'signed_out' ? 'signed_out' : 'error'; return; }
    on = r.body.deletesOn ? day(String(r.body.deletesOn)) : '';
    due = Boolean(r.body.overdue); staff = r.body.staff === true;
    view = on ? 'ok' : 'safe';
  }
  onMount(load);
  async function keep() {
    if (busy) return;
    busy = true; err = '';
    const r = await send(fetch, 'POST', '/api/me/delete', { cancel: true });
    busy = false;
    if (r.ok) { off = Number(r.body?.linkupsOff) || 0; view = 'kept'; setTimeout(() => head?.focus()); return; }
    if (r.reason === 'too_late') { view = 'late'; setTimeout(() => head?.focus()); return; }
    if (r.reason === 'signed_out') { view = 'signed_out'; return; }
    err = r.reason === 'offline' ? "MCSA didn't answer, so we can't say if that was saved. Check your signal and press it again. Pressing twice does no harm." : 'That did not work. Your account is still set to be deleted. Try again.';
  }
</script>

<svelte:head><title>Keep your account · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="keep" data-screen-code="N36" data-state={view}>
    <h1 tabindex="-1" bind:this={head}>{view === 'kept' ? 'Your account stays' : view === 'late' ? 'Your account is gone' : 'Keep your account?'}</h1>
    {#if view === 'loading' || view === 'signed_out' || view === 'error'}<PageState state={view} what="what is planned for your account" retry={load} />
    {:else if view === 'safe'}<p>Your account is not set to be deleted. There is nothing to do.</p>
    {:else if view === 'kept'}<p role="status">Your account, posts and check-ins stay. What was only on your phone, like your journal and goals, went when you asked to delete.</p>
      {#if staff}<p>{TEAM} Keeping your account does not bring them back. If you are a professional, go on call again when you are ready.</p>{/if}
      {#if off}<p>{off === 1 ? 'The link-up you planned with your crew was' : `The ${off} link-ups you planned with your crews were`} called off when you asked to delete, and the men who said they were coming were told. Plan {off === 1 ? 'it' : 'them'} again if you still want {off === 1 ? 'it' : 'them'}.</p>{/if}
    {:else if view === 'late'}<p role="status">It was deleted just before you pressed. We can't bring it back. Help never needs an account.</p>
    {:else}
      <p>You asked us to delete your account. {#if due}It was due on <b>{on}</b> and can go at any time now.{:else}It will be deleted after <b>{on}</b>.{/if} Once it is gone, nobody can bring it back.</p>
      <p class="lk-note">Until then other men don't see your posts or your profile.</p>
      {#if staff}<p>{TEAM}</p>{/if}
      <button class="lk-btn wide" aria-disabled={busy} onclick={keep}>{busy ? 'One moment…' : 'Keep my account'}</button>
      {#if err}<p role="alert">{err}</p>{/if}
      <p class="lk-note">Still want to go? Do nothing.</p>
    {/if}
    <p><a class="back" href={view === 'kept' || view === 'safe' ? '/signin/next' : '/?screen=home'} data-sveltekit-reload>Back to the app</a></p>
  </main>
</LookPage>

<style>
  .keep { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; }
  h1:focus { outline: none; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
