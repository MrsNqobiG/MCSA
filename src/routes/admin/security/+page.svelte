<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  // S1–S6 security console. Staff surface: plain words. Counts, keyed staff references and times only; never content.
  let { data, form } = $props();
  const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' });
  const when = (iso: string) => FMT.format(new Date(iso));
  const o = $derived(data.overview);
  const today = new Date().toISOString().slice(0, 10);

  let exporting = $state(false);
  let exported = $state('');
  let exportProblem = $state('');
  // GC15 (CI, WebKit): the server sent the file as an attachment, but the browser opened it as a page instead of saving it.
  // So the page fetches the file and saves it itself, as the journal does. With JavaScript off the plain form still works.
  async function exportFile(ev: SubmitEvent) {
    ev.preventDefault();
    if (exporting) return;
    const body = new FormData(ev.currentTarget as HTMLFormElement);
    exporting = true; exported = ''; exportProblem = '';
    try {
      const res = await fetch('/admin/security/evidence', { method: 'POST', body, headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok || !res.headers.get('content-disposition')) {
        const said = await res.json().then((j) => j?.message, () => '');
        exportProblem = `The file was not exported. ${said || 'Reload the page and try again.'}`;
        return;
      }
      const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'mcsa-audit-evidence.json';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await res.blob());
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
      exported = `The file should download now: ${name}.`;
    } catch {
      exportProblem = 'The file was not exported: no answer from the server. Try again.';
    } finally {
      exporting = false;
    }
  }
</script>

<svelte:head><title>Security console</title></svelte:head>

<HelpLink />
<PlainForms />

<main class="native">
  <h1>Security console</h1>
  <p class="lead">Watchers flag. Fixed rules and two admins act. A person decides what a flag means.</p>
  <p class="note" role="note">The help card, the numbers and "I'm not safe" never depend on anything on this page. Prototype: the watchers' numbers are proposals tested on synthetic traffic only.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.locked}<p class="err" role="status">Locked down. Staff can no longer read help-request words. Two admins unlock it.</p>{/if}
  {#if form?.votes}<p class="ok" role="status">{form.unlocked ? 'Unlocked: two admins agreed.' : 'Your agreement is recorded. A second, different admin must agree too.'}</p>{/if}

  <h2>Lockdown</h2>
  {#if data.lockdown}
    <p class="err lockdown">Locked down since {when(data.lockdown.startedAt)}, {data.lockdown.trigger === 'admin' ? 'by an admin' : 'by the fixed rule (overall reads past the ceiling)'}. Staff cannot read help-request words. {data.lockdown.votes} of 2 admins have agreed to unlock.</p>
    <form method="POST" action="?/unlock" class="stack">
      <input type="hidden" name="lockdownId" value={data.lockdown.id} />
      <label for="unlock-reason">Why do you agree to unlock? (logged)</label>
      <input id="unlock-reason" name="reason" required maxlength="300" />
      <button>Agree to unlock</button>
    </form>
  {:else}
    <p>Not locked down.</p>
    {#if data.readiness.admins < 2}
      <!-- L370: the rule will not start a lockdown nobody could end (L368) ⟦COPY-UNREVIEWED⟧ -->
      <p class="err" role="note" data-testid="lockdown-readiness">Only {data.readiness.admins} admin{data.readiness.admins === 1 ? '' : 's'} with two-factor sign-in can agree to unlock, and it takes two. So the fixed rule will not start an automatic lockdown, and one you start here could not be ended. Add a second admin.</p>
    {/if}
    {#if data.readiness.notStartedAt}
      <p class="err" role="note" data-testid="lockdown-not-started">At {when(data.readiness.notStartedAt)} the overall read ceiling was passed, but no lockdown was started: fewer than two admins could have ended it.</p>
    {/if}
    <form method="POST" action="?/lock" class="stack">
      <label for="lock-reason">Why are you locking down? (logged)</label>
      <input id="lock-reason" name="reason" required maxlength="300" />
      <button>Lock down now</button>
    </form>
  {/if}

  <h2>What happened, in plain words</h2>
  {#if o.timeline.length === 0}
    <p class="empty">Nothing flagged in the last {o.windowHours} hours ({o.events} events watched).</p>
  {:else}
    <ol class="timeline">
      {#each o.timeline as l, i (i)}
        <li>
          <time datetime={l.at}>{when(l.at)}</time>
          <p><strong>{l.what}</strong></p>
          <p>Touched: {l.touched}</p>
          <p>Still safe: {l.stillSafe}</p>
          <p>Next: {l.next}</p>
        </li>
      {/each}
    </ol>
  {/if}

  <h2>Flags</h2>
  <p>Fixed watcher (EWMA, CUSUM, ceilings): {o.s1.length}. Unusual sessions ({o.s2Label}): {o.s2.length}. Same-source groups: {o.groups.filter((g) => g.episodes.length > 1).length}, by pattern only, never proof of one machine or one person.</p>
  <details>
    <summary>Not watched yet</summary>
    <ul>{#each Object.entries(o.notMeasured) as [k, v] (k)}<li>{k}: {v}</li>{/each}</ul>
  </details>

  <h2>Evidence for a report</h2>
  <p>The audit entries for a range, with their hashes. Check a file on <a href="/admin/security/verify">Check an evidence file</a> (in this browser; the file is not sent anywhere), or with <code>node tools/verify-evidence.mjs</code>. It holds pseudonymous ids and staff's typed reasons: the lawyer decides what may be handed on.</p>
  <form method="POST" action="/admin/security/evidence" class="stack" onsubmit={exportFile}>
    <label for="ev-from">From</label>
    <input id="ev-from" name="from" type="date" required defaultValue={today} />
    <label for="ev-to">To (not included)</label>
    <input id="ev-to" name="to" type="date" required />
    <label for="ev-reason">Why are you exporting? (logged)</label>
    <input id="ev-reason" name="reason" required maxlength="200" />
    <button disabled={exporting}>{exporting ? 'Exporting…' : 'Export the evidence file'}</button>
  </form>
  <p aria-live="polite">{exported}</p>
  {#if exportProblem}<p class="err" role="alert">{exportProblem}</p>{/if}
</main>

<style>
  .stack { display: flex; flex-direction: column; gap: 6px; margin: 12px 0; }
  .timeline { list-style: none; padding: 0; }
  .timeline li { padding: 10px 0; border-bottom: 1px solid var(--line); }
  .timeline p { margin: 2px 0; }
  .note, .empty { margin: 12px 0; }
</style>
