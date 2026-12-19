<!-- HP-32 Directory entry detail (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). Plain copy like the directory
     list. Shows provenance: who checked each field, the verified-on date, the dial date of every number shown, and the
     source link. Removed from Gemini's draft: a maps link to a third-party service (no source for it) and a
     "report a problem" sheet that toasted "Thank you, flagged" while sending nothing (no route exists yet). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  let { data } = $props();
  const rec = $derived(data.record);
</script>

<svelte:head><title>{rec.organisation} · Help directory</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="native" data-screen-code="HP-32">
    <h1>{rec.organisation}</h1>
    {#if rec.serviceType}<p class="lede">{rec.serviceType}</p>{/if}
    <p class="note" role="note">This is not the emergency list. If you need help now, use the button above.</p>

    <section class="rec" aria-labelledby="contact-h">
      <h2 id="contact-h">Contact</h2>
      {#if rec.numbers.length > 0}
        {#each rec.numbers as n (n.href)}
          <a class="call" href={n.href} rel="noopener noreferrer">{n.kind === 'whatsapp' ? 'WhatsApp' : 'Call'} {n.value}</a>
          <p class="state">Number dialled and working on {n.dialledOn}.</p>
        {/each}
      {:else}
        <p class="state">Number not yet dialled by us, so it is not shown.</p>
      {/if}
    </section>

    <section class="rec" aria-labelledby="details-h">
      <h2 id="details-h">Details</h2>
      <dl>
        {#each rec.fields as f (f.label)}
          <div><dt>{f.label}</dt><dd>{f.value} <span class="tag">{f.state === 'auto-accepted' ? 'read by software, not yet checked by a person' : 'checked by a person'}</span></dd></div>
        {/each}
      </dl>
      <p class="state">
        {rec.verifiedOn ? `Verified on ${rec.verifiedOn}.` : 'Not yet verified by a person.'}
        {#if rec.sourceUrl}<a href={rec.sourceUrl} rel="noopener noreferrer">Source</a>{/if}
      </p>
    </section>

    <p class="state">Reporting a wrong listing from here isn't connected yet.</p>
    <p class="small"><a href="/directory">Back to the help directory</a></p>
  </main>
</LookPage>

<style>
  .note { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .rec { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: grid; gap: 8px; }
  .rec h2 { margin: 0; }
  .state { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .call { display: flex; align-items: center; justify-content: center; min-height: 52px; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(13px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.08em; text-decoration: none; }
  dl { margin: 0; display: grid; gap: 6px; }
  dt { font: 700 calc(10.5px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-muted); }
  dd { margin: 0; font-size: calc(15px * var(--lk-a)); }
  .tag { display: inline-block; padding: 2px 7px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(12px * var(--lk-a)); }
</style>
