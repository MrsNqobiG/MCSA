<!-- F65 · the sponsor desk (ST-20). An admin adds a sponsor, issues codes for its men, and keeps the count of sessions left.
     A code is shown once. The desk shows how many men joined only from 10 up, in tens, and never who. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { dayOf } from '$lib/sa-time';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  let busy = $state(false), lost = $state(''); // a refusal is said as one; only no answer is "can't say"
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  const STATE = { draft: 'Draft: no dates yet, so no code works', coming: 'Not started', active: 'Active', ended: 'Ended' };
  const send: SubmitFunction = ({ cancel }) => {
    if (busy) { cancel(); return; }
    busy = true; lost = '';
    return async ({ result, update }) => {
      if (result.type === 'error') lost = result.status === 401 || result.status === 403 ? 'You are signed out, or your second step has lapsed. Sign in again. Nothing changed.' : "MCSA didn't answer, so we can't say if that was saved. Load this page again to see.";
      else await update({ reset: result.type === 'success' });
      busy = false; await tick(); document.getElementById('desk-said')?.focus();
    };
  };
</script>

<svelte:head><title>Sponsors · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-sponsors">
  <h1>Sponsors</h1>
  <p class="lede">A sponsor offers sessions. Its men type a code to join, and their bookings use its sessions first. Nobody here or at the sponsor sees who joined.</p>
  <a class="rep" href="/admin/sponsors/report">Reports for sponsors</a>
  {#if lost}<p id="desk-said" class="said" role="alert" tabindex="-1">{lost}</p>
  {:else if form?.message}<p id="desk-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}{#if form.code} <b class="code" data-new-code>{form.code}</b>{/if}</p>{/if}

  <section aria-labelledby="g-h">
    <h2 id="g-h">The general pool</h2>
    {#if data.general}
      <p data-general>{data.general.per} sessions a man a year. {data.general.left} {data.general.kept} You set {data.general.set} on {day(data.general.since.toISOString())}.</p>
      {#if data.general.waiting}<p>{data.general.waiting} on the list for a free session.</p>{/if}
    {:else}<p data-general>Not set up. Until it is, any man can book and no limit applies.</p>{/if}
    <p class="meta">For men with no code, and for men whose sponsor's sessions are used up. Once it is set up, a man can't book when it is empty or his number for the year is used. He can join a list, and help stays open to him.</p>
    <form method="POST" action="?/general" use:enhance={send}>
      <label for="g-left">Sessions left in the general pool, not counting the ones already booked</label>
      <input id="g-left" class="num" name="sessions" inputmode="numeric" autocomplete="off" required />
      <label for="g-per">For each man a year, from the general pool (1 to 52)</label>
      <input id="g-per" class="num" name="perMan" inputmode="numeric" autocomplete="off" value={data.general?.per ?? ''} required />
      <button type="submit" class="lk-btn ghost" disabled={busy}>Save the general pool</button>
    </form>
  </section>

  {#each data.sponsors as s (s.id)}
    <section aria-labelledby={'s-' + s.id}>
      <h2 id={'s-' + s.id}>{s.name}</h2>
      <p data-contract={s.contract}><b>{STATE[s.contract]}.</b>{s.startsOn && s.endsOn ? ` ${dayOf(s.startsOn)} to ${dayOf(s.endsOn)}.` : ''}{s.contract === 'ended' ? ' No new man can join. Men already in stay in, and their page says the sessions are over.' : ''}</p>
      <p>{s.perYear} sessions a man a year. {s.men === null ? `Fewer than ${data.minGroup} men have joined, so no number is shown.` : `${s.men} or more men have joined.`}</p>
      <p data-left>{s.left} {s.kept} It was set to {s.sessionsSet} on {day(s.setOn.toISOString())}. The number is shown in tens, so that one man's booking does not show.</p>
      <form method="POST" action="?/pool" use:enhance={send}>
        <input type="hidden" name="sponsorId" value={s.id} />
        <label for={'p-' + s.id}>Sessions left for {s.name}</label>
        <input id={'p-' + s.id} class="num" name="sessions" inputmode="numeric" autocomplete="off" aria-describedby={'ph-' + s.id} required />
        <p id={'ph-' + s.id} class="meta">Not counting the ones already booked.</p>
        <button type="submit" class="lk-btn ghost" disabled={busy}>Save sessions left for {s.name}</button>
      </form>
      <form method="POST" action="?/dates" use:enhance={send}>
        <input type="hidden" name="sponsorId" value={s.id} />
        <label for={'f-' + s.id}>First day of the contract with {s.name}</label>
        <input id={'f-' + s.id} class="day" type="date" name="from" value={s.startsOn ?? ''} required />
        <label for={'t-' + s.id}>Last day of the contract with {s.name}</label>
        <input id={'t-' + s.id} class="day" type="date" name="to" value={s.endsOn ?? ''} required />
        <button type="submit" class="lk-btn ghost" disabled={busy}>Save the dates for {s.name}</button>
      </form>
      {#if s.codes.length}
        <ul>
          {#each s.codes as c, i (c.id)}
            <li>
              <span>Code {i + 1}: {c.state}{c.state === 'live' ? `, until ${day(c.expiresAt)}` : c.state === 'expired' ? ` on ${day(c.expiresAt)}` : ''}</span>
              {#if c.state === 'live'}
                <form method="POST" action="?/takeBack" use:enhance={send}>
                  <input type="hidden" name="codeId" value={c.id} />
                  <button type="submit" class="lk-btn ghost" disabled={busy}>Take back code {i + 1} of {s.name}</button>
                </form>
              {/if}
            </li>
          {/each}
        </ul>
      {:else}<p class="meta">No codes yet.</p>{/if}
      {#if s.contract === 'coming' || s.contract === 'active'}<p class="meta">Issue one code for a whole group, never one for each man. A code only one man has can show who he is. It stops on the last day of the contract at the latest.</p>
      <form method="POST" action="?/code" use:enhance={send}>
        <input type="hidden" name="sponsorId" value={s.id} />
        <label for={'d-' + s.id}>Days a new code for {s.name} works (1 to {data.maxDays})</label>
        <input id={'d-' + s.id} class="num" name="days" inputmode="numeric" autocomplete="off" required />
        <button type="submit" class="lk-btn" disabled={busy}>Issue a code for {s.name}</button>
      </form>{/if}
    </section>
  {:else}
    <p>No sponsors yet.</p>
  {/each}

  <h2 id="add-h">Add a sponsor</h2>
  <form method="POST" action="?/add" use:enhance={send} aria-labelledby="add-h">
    <label for="a-name">Sponsor's name (men see it on their Sponsor code page)</label>
    <input id="a-name" name="name" maxlength="80" autocomplete="off" required />
    <label for="a-year">Sessions a man a year (1 to 52)</label>
    <input id="a-year" class="num" name="perYear" inputmode="numeric" autocomplete="off" required />
    <label for="a-pool">Sessions paid for</label>
    <input id="a-pool" class="num" name="sessions" inputmode="numeric" autocomplete="off" required />
    <label for="a-from">First day of the contract</label>
    <input id="a-from" class="day" type="date" name="from" required />
    <label for="a-to">Last day of the contract</label>
    <input id="a-to" class="day" type="date" name="to" required />
    <button type="submit" class="lk-btn" disabled={busy}>Add sponsor</button>
  </form>
</main>
</LookPage>

<style>
  main, section { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, ul { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  form { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  label { font-weight: 600; }
  input:not([type='hidden']) { min-height: 48px; width: 100%; max-width: 24em; padding: 0 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); }
  input.num { width: 8em; }
  input.day { width: 12em; }
  .rep { display: inline-flex; align-items: center; min-height: 48px; }
  .code { letter-spacing: 0.06em; white-space: nowrap; }
  .meta { color: var(--t-muted); }
  .said:focus { outline: 2px solid var(--t-text); outline-offset: 4px; }
</style>
