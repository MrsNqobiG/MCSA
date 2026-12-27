<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  type Device = (typeof data.devices)[number];
  const when = (iso: string) => WHEN.format(new Date(iso)), set = $derived(form && 'kept' in form && form.kept ? form.kept : data.set), HOURS = Array.from({ length: 24 }, (_, h) => h);
  // sent, shown and opened are three facts: never say more than the last one known
  const state = (d: Device) => d.gone ? 'This phone stopped taking alerts. Add it again from that phone.' : !d.sent ? 'Not tested yet.'
    : `Last alert ${when(d.sent)}: ${d.opened ? 'opened.' : d.shown ? 'shown on this phone, not opened.' : d.accepted ? 'sent. The phone has not said it was shown.' : 'it did not go out.'}`;
  const working = $derived(data.devices.some((d) => !d.gone));
  const KINDS: [string, string][] = [['report', 'A report comes in'], ['held', 'A post is held for a person'], ['look', 'Someone asks for a second look']];
</script>

<!-- MD-24 Moderator alert settings (L979). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Alerts on my phone</title><script src="/staff-alerts.js" defer></script></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-24">
  <h1>Alerts on my phone</h1>
  <p>MCSA can tell this phone that something waits in your queues, even when the app is closed. It is off until you turn it on.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'done' in form && form.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <h2>Tell me when</h2>
    <form method="POST" action="?/save" class="fields">
      {#each KINDS as [k, words] (k)}<label class="tick"><input type="checkbox" name="kind" value={k} checked={set.kinds.some((x) => x === k)} /> {words}</label>{/each}
      <fieldset><legend>Quiet hours, South African time</legend>
        <p>Nothing is sent to you in these hours, or while you are on a break.</p>
        {#each [['from', 'From', set.from], ['to', 'Until', set.to]] as const as [n, words, was] (n)}
          <label>{words}<select name={n}><option value="">No quiet hours</option>{#each HOURS as h (h)}<option value={h} selected={was === h}>{String(h).padStart(2, '0')}:00</option>{/each}</select></label>
        {/each}
      </fieldset>
      <button>Save</button>
    </form>
    <h2>What your locked phone shows</h2>
    <p class="box">{data.line}</p>
    <p>Always these words. They never say what waits, or who it is about. Many things at once are one line.</p>

    <h2>My phones</h2>
    {#if !data.key}<p class="box"><b>Phone alerts are not switched on for this server.</b> Nobody's phone will be told. Keep your queues open.</p>
    {:else}
      {#if !working}<p class="box"><b>No phone of yours is set up.</b> You will not be told, whatever you ticked above.</p>{/if}
      <form method="POST" action="?/add" id="add" data-key={data.key}><input type="hidden" name="subscription" /><input type="hidden" name="old" /><button>Turn on alerts on this phone</button></form>
      <p id="say" role="status"></p>
      <noscript><p class="box">Turning alerts on needs JavaScript.</p></noscript>
      <p>On an iPhone, open MCSA in Safari, tap Share, then Add to Home Screen. Open MCSA from the new icon and come back here. It needs iOS 16.4 or newer.</p>
    {/if}
    {#if data.devices.length}
      <ul>{#each data.devices as d (d.id)}<li>
        <h3>{d.label}, added {when(d.added)}</h3><p>{state(d)}</p>
        <div class="row">
          {#if data.key && !d.gone}<form method="POST" action="?/test"><input type="hidden" name="id" value={d.id} /><button aria-label="Send a test to {d.label}, added {when(d.added)}">Send a test</button></form>{/if}
          <form method="POST" action="?/remove"><input type="hidden" name="id" value={d.id} /><button class="ghost" aria-label="Remove {d.label}, added {when(d.added)}">Remove</button></form>
        </div></li>{/each}</ul>
    {/if}
    <p>A man who asks for help does not wait for this. That alert goes to the professionals on call, by its own road.</p>
  {/if}
  <a class="back" href="/staff/shift">Your shift</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
  legend { font-weight: 600; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
</style>
