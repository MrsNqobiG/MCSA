<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import type { Device } from '$lib/server/staff-push';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const when = (iso: string) => new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  // accepted, shown and opened are three different facts: never say more than the last one known
  const state = (d: Device) => d.gone ? 'This phone stopped taking alerts. Add it again from that phone.'
    : d.lost ? 'No alert can go to this phone now. The fault is on our side. Tell an admin' + (data.canKeep ? ', and add it again from that phone.' : '. Do not add it again yet: it can not be saved now.') // ⟦COPY-UNREVIEWED⟧
    : !d.sent ? 'Not tested yet.'
    : `Last alert ${when(d.sent)}: ${d.opened ? 'opened.' : d.shown ? 'shown on this phone, not opened.' : d.accepted ? 'sent. The phone has not said it was shown.' : 'it did not go out.'}`;
  const working = $derived(data.devices.some((d) => !d.gone && !d.lost));
</script>

<svelte:head><title>Alerts on my phone</title><script src="/staff-alerts.js" defer></script></svelte:head>

<HelpLink />

<main class="plain-page">
  <h1>Alerts on my phone</h1>
  <p>When someone is waiting for a person, MCSA can tell this phone, even when the app is closed. The alert never says who or why.</p>
  <!-- the page loads anew after a form, and a screen reader does not say an alert that was there from the start -->
  {#if form?.message}<!-- svelte-ignore a11y_autofocus --><p class="box" role="alert" tabindex="-1" autofocus>{form.message}</p>{/if}
  {#if form?.done}<!-- svelte-ignore a11y_autofocus --><p class="box" role="status" tabindex="-1" autofocus={!form.message}>{form.done}</p>{/if}

  {#if !data.key}
    <p class="box"><b>Phone alerts are not switched on for this server.</b> Nobody's phone will be told. Keep the on-call queue open.</p>
  {:else}
    {#if !working}<p class="box"><b>{data.devices.some((d) => d.lost && !d.gone) ? 'No phone of yours can be told.' : 'No phone of yours is set up.'}</b> You will not be told when someone is waiting.</p>{/if}
    {#if !data.canKeep}<p class="box"><b>No phone can be added now.</b> The fault is on our side: tell an admin. Keep the on-call queue open.</p><!-- ⟦COPY-UNREVIEWED⟧ -->
    {:else}<form method="POST" action="?/add" id="add" data-key={data.key}>
      <input type="hidden" name="subscription" /><input type="hidden" name="old" />
      <button>Turn on alerts on this phone</button>
    </form>
    <p id="say" role="status"></p>
    <noscript><p class="box">Turning alerts on needs JavaScript.</p></noscript>{/if}
  {/if}

  {#if data.devices.length}
    <h2>My phones</h2>
    <ul>
      {#each data.devices as d (d.id)}
        <li>
          <h3>{d.label}, added {when(d.added)}</h3>
          <p>{state(d)}</p>
          <div class="row">
            {#if data.key && !d.gone && !d.lost}<form method="POST" action="?/test"><input type="hidden" name="id" value={d.id} /><button aria-label="Send a test to {d.label}, added {when(d.added)}">Send a test</button></form>{/if}
            <form method="POST" action="?/remove"><input type="hidden" name="id" value={d.id} /><button class="ghost" aria-label="Remove {d.label}, added {when(d.added)}">Remove</button></form>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  {#if data.sms}
    <h2>SMS</h2>
    {#if data.canKeep}<form method="POST" action="?/phone" class="fields">
      <label>{data.sms.phone === 'saved' ? 'A number is saved. Type a new one, or leave it empty to remove it.' : data.sms.phone === 'lost' ? 'Your number could not be opened, so no SMS can reach you. The fault is on our side. Type it again.' : 'My cell number, for alerts only'}
        <input name="phone" type="tel" autocomplete="tel" maxlength="30" /></label>
      <button class="ghost">Save</button>
    </form>
    {:else}<p>{data.sms.phone === 'none' ? '' : 'Your number could not be opened, so no SMS can reach you. '}No number can be saved now. The fault is on our side: tell an admin.</p>
      {#if data.sms.phone !== 'none'}<form method="POST" action="?/phone"><input type="hidden" name="phone" value="" /><button class="ghost">Remove my number</button></form>{/if}
    {/if}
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
