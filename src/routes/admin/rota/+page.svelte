<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const DUTY = { first: 'On call', backup: 'Backup', moderator: 'Moderator' } as const, IDS = ['first', 'backup', 'moderator'] as const;
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), DAY = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }), dayName = (d: string) => DAY.format(new Date(d + 'T00:00:00Z'));
  const DID: Record<string, string> = { put: 'On the plan. They are asked to say yes or no.', off: 'Taken off the plan.', swapped: 'The swap is on the plan. Both are told.', not_swapped: 'The shift stays as it was. Both are told.' };
  const unsaid = $derived(data.shifts.filter((s) => data.needs[s.duty] && s.answer === null).length), k = $derived((form?.kept ?? {}) as Record<string, string>);
</script>

<!-- N66 Roster (F238). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Who is on duty</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N66" data-week={data.week}>
  <h1>Who is on duty</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>This is a plan. It does not switch anybody's alerts on: each professional still puts himself on call.</p>
  <h2>{dayName(data.week)} to {dayName(data.last)}</h2>
  <nav class="row" aria-label="Weeks"><a class="back" href="/admin/rota?week={data.before}">Week before</a><a class="back" href="/admin/rota?week={data.after}">Week after</a></nav>
  {#if data.down}<p class="box" role="alert">The plan could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.swaps.length}<h2>Swaps waiting for you</h2>
      <p>Two people agreed. Until you say yes, the shift stays with the first one.</p>
      <ul class="rows">{#each data.swaps as w (w.id)}<li data-swap={w.by}><b>{w.taker} for {w.by}, {DUTY[w.duty].toLowerCase()}</b><span>{at(w.from)} to {at(w.to)}</span>
        <div class="row">{#each ['yes', 'no'] as say (say)}<form method="POST" action="?week={data.week}&/swap"><input type="hidden" name="id" value={w.id} /><input type="hidden" name="week" value={data.week} /><input type="hidden" name="say" value={say} /><button class:ghost={say === 'no'} aria-label="{say === 'yes' ? 'Agree' : 'Do not agree'}: {w.taker} for {w.by}, {at(w.from)}">{say === 'yes' ? 'Agree' : 'Do not agree'}</button></form>{/each}</div></li>{/each}</ul>{/if}
    <h2>Hours nobody covers</h2>
    {#each IDS as d (d)}{#if data.needs[d]}
      <section aria-label={DUTY[d]} data-gaps={d}><p><b>{DUTY[d]}</b></p>
        {#if data.gaps[d].length}<ul class="rows">{#each data.gaps[d].slice(0, 12) as g (g.from)}<li>{at(g.from)} to {at(g.to)}{g.short > 1 ? `, ${g.short} people short` : ''}</li>{/each}</ul>{#if data.gaps[d].length > 12}<p>And {data.gaps[d].length - 12} more.</p>{/if}
        {:else}<p>Every hour that is left is covered.</p>{/if}
      </section>
    {/if}{/each}
    {#if unsaid}<p>{unsaid} {unsaid === 1 ? 'shift is' : 'shifts are'} counted here, but nobody has said yes to {unsaid === 1 ? 'it' : 'them'} yet.</p>{/if}

    <h2>The plan</h2>
    {#if data.shifts.length}<ul class="rows">{#each data.shifts as s (s.id)}<li data-shift={s.who} data-answer={s.answer ?? 'none'}><b>{s.who}, {DUTY[s.duty].toLowerCase()}</b><span>{at(s.from)} to {at(s.to)}</span><span>{s.answer === 'yes' ? 'Said yes' : s.answer === 'no' ? "Can't do it. Find somebody else, then take this off." : 'Has not answered yet'}</span>
      {#if new Date(s.to) > new Date()}<form method="POST" action="?week={data.week}&/off"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="week" value={data.week} /><button class="ghost" aria-label="Take off: {s.who}, {at(s.from)}">Take off</button></form>{/if}</li>{/each}</ul>
    {:else}<p>Nobody is on the plan for this week.</p>{/if}

    <h2>Put somebody on</h2>
    {#if data.who.length}
    <form method="POST" action="?week={data.week}&/put" class="fields">
      <label>Duty<select name="duty">{#each IDS as d (d)}<option value={d} selected={k.duty === d}>{DUTY[d]}</option>{/each}</select></label>
      <label>Who<select name="who"><optgroup label="Professionals (on call or backup)">{#each data.who.filter((w) => w.expert) as w (w.handle)}<option value={w.handle} selected={k.who === w.handle}>{w.handle}</option>{/each}</optgroup><optgroup label="Moderators and admins">{#each data.who.filter((w) => !w.expert) as w (w.handle)}<option value={w.handle} selected={k.who === w.handle}>{w.handle}</option>{/each}</optgroup></select></label>
      <label>Day<input type="date" name="day" required min={data.today} value={k.day ?? (data.week > data.today ? data.week : data.today)} /></label>
      <label>From<select name="from">{#each Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`) as h (h)}<option value={h} selected={(k.from ?? '18:00') === h}>{h}</option>{/each}</select></label>
      <label>How many hours<select name="hours">{#each Array.from({ length: data.longest }, (_, i) => String(i + 1)) as h (h)}<option value={h} selected={(k.hours ?? '8') === h}>{h}</option>{/each}</select></label>
      <button>Put on the plan</button>
    </form>
    {:else}<p>There is nobody to put on yet.</p>{/if}
  {/if}
  <a class="back" href="/admin/power-cuts">Power cuts</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; overflow-wrap: anywhere; }
  .rows span { font-size: 15px; }
  input, select { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
