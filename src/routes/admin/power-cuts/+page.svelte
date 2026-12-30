<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), k = $derived((form?.kept ?? {}) as Record<string, string>), DUTY = { first: 'on call', backup: 'backup', moderator: 'moderator' } as const, DID: Record<string, string> = { add: 'On the list. Whoever is on the plan then was told.', off: 'Taken off the list.' };
  const HOURS = ['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '6', '8', '12', '24'];
</script>

<!-- AD-15 Load-shedding plan (F243). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Power cuts</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="AD-15">
  <h1>Power cuts</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>MCSA gets no power-cut times by itself. Type in the ones you hear of, and see if enough people are on duty then.</p>
  <p>In a cut we want {data.wanted.first} on call and {data.wanted.backup} as backup, because one of them can lose signal. The help card on a man's phone works without power at our side.</p>
  <h2>Coming cuts</h2>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.all.length}
    <ul class="rows">{#each data.all as c (c.id)}<li data-cut={c.where} data-short={c.short.length ? 'yes' : 'no'}>
      <b>{c.where}</b><span>{at(c.from)} to {at(c.to)}. Heard from: {data.heard[c.heard].toLowerCase()}.</span>
      {#each c.short as s (s.duty)}<p class="box"><b>Too few {DUTY[s.duty]}.</b> {s.gaps.map((g) => `${g.short} more from ${at(g.from)} to ${at(g.to)}`).join('; ')}.</p>{:else}<span>Enough people are on the plan.</span>{/each}
      {#if c.people.length}<span>On the plan then: {c.people.map((p) => `${p.who} (${DUTY[p.duty]}${p.answer === 'no' ? ", can't" : p.answer === 'yes' ? '' : ', has not answered'})`).join(', ')}.</span>{:else}<span>Nobody is on the plan then.</span>{/if}
      <div class="row"><a class="back" href="/admin/rota?week={new Date(Date.parse(c.from) + 7_200_000).toISOString().slice(0, 10)}" aria-label="Open the plan for {c.where}, {at(c.from)}">Open the plan</a><form method="POST" action="?/off"><input type="hidden" name="id" value={c.id} /><button class="ghost" aria-label="Take off: {c.where}, {at(c.from)}">Take off</button></form></div>
    </li>{/each}</ul>
  {:else}<p>None on the list. That does not mean there are none.</p>{/if}

  <h2>Add a cut</h2>
  <form method="POST" action="?/add" class="fields">
    <label>Where<select name="where"><option value="all" selected={k.where === 'all'}>The whole country</option>{#each data.provinces as p (p)}<option value={p} selected={k.where === p}>{p}</option>{/each}</select></label>
    <label>From<input type="datetime-local" name="from" required value={k.from ?? data.now} /></label>
    <label>How many hours<select name="hours">{#each HOURS as h (h)}<option value={h} selected={(k.hours ?? '2.5') === h}>{h}</option>{/each}</select></label>
    <label>Who said so<select name="heard">{#each Object.entries(data.heard) as [v, name] (v)}<option value={v} selected={k.heard === v}>{name}</option>{/each}</select></label>
    <button>Add it</button>
  </form>
  <a class="back" href="/admin/rota">Who is on duty</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; overflow-wrap: anywhere; }
  .rows span { font-size: 15px; }
  input, select { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
