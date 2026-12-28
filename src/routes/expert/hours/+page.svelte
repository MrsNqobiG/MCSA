<!-- N45 "My hours" (L1140): one tick for each time in the week. Nothing here puts anyone on call: that is the switch on /expert. Plain copy. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const DAY = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
</script>

<svelte:head><title>My hours · Expert</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="N45">
    <h1>My hours</h1>
    {#if form?.saved}<p class="said" role="status">{data.open?.length ? "Saved. Men see these times now." : "Saved. Men can't ask you for new sessions until you open a time."}</p>{/if}
    <p>Tick the times you can take a session. It's the same every week. {data.open ? '' : "You haven't set them yet, so every time is open."}</p>
    <p class="small">Sessions already asked for or confirmed don't change. This doesn't put you on call.</p>
    <form method="POST">
      {#each data.week as d (d)}
        <fieldset>
          <legend>{DAY[d]}</legend>
          {#each data.times as t (t)}<label><input type="checkbox" name="open" value="{d} {t}" checked={!data.open || data.open.includes(`${d} ${t}`)} /> <span class="vh">{DAY[d]}</span> {t}</label>{/each}
        </fieldset>
      {/each}
      <button class="lk-btn wide">Save my hours</button>
    </form>
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  form { display: flex; flex-direction: column; gap: 0; }
  fieldset { margin: 0; padding: 14px 0; border: 0; border-top: 1px solid var(--lk-hair); display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(88px * var(--lk-a)), 1fr)); gap: 0 12px; }
  legend { float: left; width: 100%; grid-column: 1 / -1; padding: 0; font-weight: 700; }
  label { display: flex; align-items: center; gap: 10px; min-height: 48px; cursor: pointer; }
  input { width: 22px; height: 22px; min-height: 0; margin: 0; flex: none; accent-color: var(--t-accent); }
  button { margin-top: 16px; }
  .said { font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
