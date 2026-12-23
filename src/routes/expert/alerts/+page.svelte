<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import type { Device } from '$lib/server/staff-push';
  let { data, form } = $props();
  const when = (iso: string) => new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  // accepted, shown and opened are three different facts: never say more than the last one known
  const state = (d: Device) => d.gone ? 'This phone stopped taking alerts. Add it again from that phone.'
    : !d.sent ? 'Not tested yet.'
    : `Last alert ${when(d.sent)}: ${d.opened ? 'opened.' : d.shown ? 'shown on this phone, not opened.' : d.accepted ? 'sent. The phone has not said it was shown.' : 'it did not go out.'}`;
  const working = $derived(data.devices.some((d) => !d.gone));
</script>

<svelte:head><title>Alerts on my phone</title><script src="/staff-alerts.js" defer></script></svelte:head>

<!-- never hydrated (csr = false), so the browser build leaves this markup out: it would only be dead weight there -->
{#if import.meta.env.SSR}
<HelpLink />

<main class="native">
  <h1>Alerts on my phone</h1>
  <p>When someone is waiting for a person, MCSA can tell this phone, even when the app is closed. The alert never says who or why.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}

  {#if !data.key}
    <p class="box"><b>Phone alerts are not switched on for this server.</b> Nobody's phone will be told. Keep the on-call queue open.</p>
  {:else}
    {#if !working}<p class="box"><b>No phone of yours is set up.</b> You will not be told when someone is waiting.</p>{/if}
    <form method="POST" action="?/add" id="add" data-key={data.key}>
      <input type="hidden" name="subscription" /><input type="hidden" name="old" />
      <button>Turn on alerts on this phone</button>
    </form>
    <p id="say" role="status"></p>
    <noscript><p class="box">Turning alerts on needs JavaScript.</p></noscript>
  {/if}

  {#if data.devices.length}
    <h2>My phones</h2>
    <ul>
      {#each data.devices as d (d.id)}
        <li>
          <h3>{d.label}, added {when(d.added)}</h3>
          <p>{state(d)}</p>
          <div class="row">
            {#if data.key && !d.gone}<form method="POST" action="?/test"><input type="hidden" name="id" value={d.id} /><button aria-label="Send a test to {d.label}, added {when(d.added)}">Send a test</button></form>{/if}
            <form method="POST" action="?/remove"><input type="hidden" name="id" value={d.id} /><button class="ghost" aria-label="Remove {d.label}, added {when(d.added)}">Remove</button></form>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  {#if data.sms}
    <h2>SMS</h2>
    <form method="POST" action="?/phone" class="fields">
      <label>{data.sms.saved ? 'A number is saved. Type a new one, or leave it empty to remove it.' : 'My cell number, for alerts only'}
        <input name="phone" type="tel" autocomplete="tel" maxlength="30" /></label>
      <button class="ghost">Save</button>
    </form>
  {/if}

  {#if data.unreachable}
    <h2>Who cannot be told</h2>
    {#if data.unreachable.length}
      <p>These people would be alerted now, but have no working phone set up:</p>
      <ul class="plain">{#each data.unreachable as u (u.handle)}<li>{u.handle} ({u.why})</li>{/each}</ul>
    {:else}<p>Everyone on call, the backups and the admins have a phone set up.</p>{/if}
  {/if}

  <h2>On an iPhone</h2>
  <ol>
    <li>Open MCSA in Safari.</li>
    <li>Tap Share, then Add to Home Screen.</li>
    <li>Open MCSA from the new icon, sign in, and come back to this page.</li>
    <li>Tap "Turn on alerts on this phone" and allow notifications.</li>
  </ol>
  <p>It needs iOS 16.4 or newer.</p>
  <a class="back" href={data.back}>Back</a>
</main>
{/if}

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 18px; margin: 12px 0 0; }
  h3 { font-size: 15px; margin: 0; }
  p, ol, ul { margin: 0; }
  ul { padding: 0; list-style: none; display: flex; flex-direction: column; gap: 12px; }
  ul:not(.plain) li { border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .box { background: var(--wash); color: var(--ink); border-radius: 10px; padding: 10px 12px; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .fields, label { display: flex; flex-direction: column; gap: 8px; }
  input { min-height: 48px; border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; font-size: 16px; background: var(--white); color: var(--ink); }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: 0; background: var(--ink); color: var(--white); font-weight: 700; font-size: 15px; }
  button.ghost { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .back { min-height: 48px; display: flex; align-items: center; color: var(--ink); font-weight: 700; }
</style>
