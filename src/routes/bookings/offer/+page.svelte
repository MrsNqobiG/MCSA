<!-- PR-22, the man's side (L1138): "Can you do this time instead?" One yes or no. What he had stands until he says yes. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  let { data, form } = $props();
  const o = $derived(data.offer);
</script>

<svelte:head><title>Another time · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="PR-22" data-state={data.state}>
    <h1>Another time?</h1>
    {#if form?.message}<p class="said" role="alert">{form.message}</p>{/if}
    {#if form?.done}
      <p class="said" role="status">{form.done === 'yes' ? 'Your session is confirmed for the new time.' : 'We told them you can\'t do that time. What you had still stands.'}</p>
    {:else if data.state !== 'ok'}<PageState state={data.state} what="this" retry={() => location.reload()} />
    {:else if o}
      <p><b>{o.who}</b> asks if you can do a different time.</p>
      <dl><dt>{o.sure ? 'Your session now' : 'You asked for'}</dt><dd>{o.asked}</dd><dt>They can do</dt><dd class="new">{o.offered}</dd></dl>
      <form method="POST">
        <input type="hidden" name="id" value={o.id} /><input type="hidden" name="at" value={o.at} />
        <button class="lk-btn wide" name="answer" value="yes">Yes, that works</button>
        <button class="lk-btn ghost wide" name="answer" value="no">No, that doesn't work</button>
      </form>
      <p class="small">If you say no, {o.sure ? 'your session stays as it is' : 'your own request still stands'}. You can also pick another time yourself, or cancel, from My bookings.</p>
    {:else if !form?.message}<p>There's no other time to answer here now.</p>{/if}
    <p><a class="back" href="/bookings">My bookings</a></p>
  </main>
</LookPage>

<style>
  p, dl, dd { margin: 0; overflow-wrap: anywhere; }
  dl { display: flex; flex-direction: column; gap: 4px; padding: 18px 0; border-block: 1px solid var(--lk-hair); }
  dt { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  dt:not(:first-child) { margin-top: 12px; }
  .new { font: 500 calc(27px * var(--lk-a)) / 1.15 var(--lk-display); font-variant-numeric: lining-nums; }
  form { display: flex; flex-direction: column; gap: 12px; }
  .said { font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
