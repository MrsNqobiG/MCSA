<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // Directory surface: plain copy, no kasi voice (like the crisis and expert surfaces).
  let { data } = $props();
</script>

<svelte:head><title>Help directory</title></svelte:head>

<HelpLink />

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

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 18px; margin: 0; }
  .lead { margin: 0; font-size: 15px; }
  .note { color: var(--muted); font-size: 12.5px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .empty { color: var(--muted); margin: 0; }
  .filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; }
  label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); flex: 1 1 120px; }
  select { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 10px; font-size: 16px; background: var(--white); color: var(--ink); }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  .rec { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .type, .meta, .state { margin: 0; font-size: 12.5px; color: var(--muted); }
  .pending { border-left: 3px solid var(--ink); padding-left: 8px; }
  .call { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 12px; background: var(--ink); color: var(--white); font-weight: 700; text-decoration: none; }
  dl { margin: 0; display: flex; flex-direction: column; gap: 6px; }
  dt { font-size: 12px; color: var(--muted); }
  dd { margin: 0; font-size: 15px; }
  .tag { display: inline-block; font-size: 11.5px; color: var(--muted); border: 1px solid var(--wash); border-radius: 8px; padding: 1px 6px; }
  a { color: var(--ink); }
</style>
