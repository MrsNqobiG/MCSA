<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  // Directory surface: plain copy, no kasi voice (like the crisis and expert surfaces).
  let { data } = $props();
</script>

<svelte:head><title>Help directory</title><meta name="description" content="South African organisations that offer support. This is not the emergency list: for that, open the help numbers." /></svelte:head>

<HelpLink />

<LookPage>
<main class="native">
  <h1>Help directory</h1>
  <p class="lead">Organisations that offer support. This is not the emergency list. If you need help now, use the button above.</p>
  <p class="note" role="note">Prototype. Every phone number shown here was dialled by a person on the date shown. An organisation whose number has not been dialled yet is listed without a number.</p>

  {#if data.total === 0}
    <p class="empty">No organisations have been checked yet, so none are listed. Nothing is shown here until a person has verified it.</p>
  {:else}
    <form method="GET" class="filters">
      <label>Province
        <select name="province">
          <option value="">All</option>
          {#each data.provinces as p (p)}<option value={p} selected={p === data.province}>{p}</option>{/each}
        </select>
      </label>
      <label>Language
        <select name="language">
          <option value="">All</option>
          {#each data.languages as l (l)}<option value={l} selected={l === data.language}>{l}</option>{/each}
        </select>
      </label>
      <button>Filter</button>
    </form>
    {#if data.records.length === 0}<p class="empty">Nothing matches that filter.</p>{/if}
    {#each data.records as r (r.id)}
      <article class="rec">
        <h2>{r.organisation}</h2>
        {#if r.serviceType}<p class="type">{r.serviceType}</p>{/if}
        {#if r.numberState === 'dialled'}
          {#each r.numbers as n (n.value + n.kind)}
            <a class="call" href={n.href} rel="noopener noreferrer">{n.kind === 'whatsapp' ? 'WhatsApp' : 'Call'} {n.value}</a>
            <p class="state">Number dialled and working on {n.dialledOn}.</p>
          {/each}
        {:else}
          <p class="state pending">Number not yet dialled by us, so it is not shown.</p>
        {/if}
        <dl>
          {#each r.fields as f (f.label)}
            <div><dt>{f.label}</dt><dd>{f.value} <span class="tag">{f.state === 'auto-accepted' ? 'read by software, not yet checked by a person' : 'checked by a person'}</span></dd></div>
          {/each}
        </dl>
        <p class="meta">
          {r.verifiedOn ? `Verified on ${r.verifiedOn}.` : 'Not yet verified by a person.'}
          {#if r.sourceUrl}<a href={r.sourceUrl} rel="noopener noreferrer">Source</a>{/if}
        </p>
      </article>
    {/each}
  {/if}
</main>
</LookPage>

<style>
  /* U2b: the look comes from the shared page shell (look.css .lk-page); here only this page's own parts */
  .note { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
  .filters label { flex: 1 1 130px; }
  .filters button { width: auto; padding: 0 20px; }
  .rec { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: grid; gap: 8px; }
  .rec h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .type, .meta, .state { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .call { display: flex; align-items: center; justify-content: center; min-height: 52px; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(13px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.08em; text-decoration: none; }
  dl { margin: 0; display: grid; gap: 6px; }
  dt { font: 700 calc(10.5px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-muted); }
  dd { margin: 0; font-size: calc(15px * var(--lk-a)); }
  .tag { display: inline-block; padding: 2px 7px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(12px * var(--lk-a)); }
</style>
