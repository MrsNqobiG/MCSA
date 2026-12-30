<!-- F498: what he pressed on this page with no signal, still on his phone (src/lib/jobs.ts). It goes once, by itself, when MCSA answers; he can take
     it back; and a no is told in MCSA's own words. Shown only once the server has said whose phone this is (his-phone.js). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { invalidateAll } from '$app/navigation';
  import { hisPhone } from '$lib/his-phone.js';
  import { dropJob, dropJobsAbout, jobs, keepJob, sendJobs, type Kept } from '$lib/jobs';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  /** `sent`: some of it went, for a page that reads its own addresses. `href`: the page these belong to. `words`: the field that holds what he wrote, shown to him here. `back`: he takes one back, so his words can go into their box again. */
  let { href, words: box = 'body', back, sent }: { href: string; words?: string; back?: (j: Kept) => void; sent?: () => void } = $props();
  let list = $state<Kept[]>([]), said = $state(''), busy = $state(false), line = $state<HTMLElement>();
  const words = (j: Kept) => j.fields.find(([k]) => k === box)?.[1] ?? '';

  async function show() {
    const now = (await jobs().catch(() => [])).filter((j) => j.href === href), ids = new Set(now.map((j) => j.id));
    const gone = list.filter((j) => !ids.has(j.id) && j.no === undefined).length;
    list = now;
    if (gone) { said = gone === 1 ? 'What waited on your phone was sent.' : 'What waited on your phone was sent. All of it that is not listed here has gone.'; await invalidateAll(); sent?.(); }
  }
  /**
   * F501: before he presses anything about the same thing again. What waited goes first (and one that is on its way is let through first), so an
   * old choice can never land after a newer one.
   */
  export async function fresh(job: string): Promise<void> {
    if (!(await jobs().catch(() => [])).some((j) => j.job === job)) return;
    await dropJobsAbout(job).catch(() => {});
    list = list.filter((j) => j.job !== job); said = '';
  }
  /** The answer to a form that got none: kept here, or false when this phone can't. */
  export async function keep(what: string, job: string, action: URL, fields: FormData): Promise<boolean> {
    return hold({ job, what, url: action.pathname + action.search, fields: [...fields].flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : [])) });
  }
  /** The same for a page that sends to an address of MCSA's with no form. */
  export const keepCall = (what: string, job: string, url: string, body: unknown, how: { via?: 'DELETE'; fine?: string } = {}): Promise<boolean> => hold({ job, what, url, fields: [['json', JSON.stringify(body)]], json: true, ...how });
  async function hold(j: Pick<Kept, 'job' | 'what' | 'url' | 'fields' | 'json' | 'via' | 'fine'>): Promise<boolean> {
    if (!(await keepJob({ ...j, href, tried: true }))) return false;
    list = (await jobs().catch(() => [])).filter((j) => j.href === href);
    said = 'MCSA did not answer, so this is kept on your phone, encrypted. It goes once, by itself, when you have signal.';
    return true;
  }
  async function take(j: Kept) {
    const there = await dropJob(j.id).catch(() => false);
    if (there) { list = list.filter((x) => x.id !== j.id); back?.(j); said = j.no !== undefined ? '' : 'Taken back. If it had reached MCSA already, this page shows it when you have signal.'; } else await show();
    await tick(); if (said) line?.focus();
  }
  async function now() {
    if (busy) return;
    busy = true; said = '';
    await sendJobs(fetch).catch(() => {}); await show(); busy = false;
    if (list.some((j) => j.no === undefined)) said = 'It could not go yet. It is still on your phone.';
    await tick(); line?.focus();
  }
  onMount(() => {
    const again = () => { if (list.length && !busy) void show(); };
    void (async () => { if (!(await hisPhone())) return; await show(); if (list.some((j) => j.no === undefined)) { await sendJobs(fetch).catch(() => {}); await show(); } })();
    addEventListener('mcsa:sent', again);
    return () => removeEventListener('mcsa:sent', again);
  });
</script>

<section class="waiting" class:none={!list.length && !said} aria-label="Not sent yet" data-waiting={list.length}>
  <p role="status" tabindex="-1" bind:this={line}>{said}</p>
  {#if list.length}
    <ul>
      {#each list as j (j.id)}
        <li>
          <strong>{j.no === undefined ? 'Not sent yet' : 'Not sent'}: {j.what}</strong>
          {#if words(j)}<span class="words">{words(j)}</span>{/if}
          <span class="small">{j.no === undefined ? `On this phone only since ${FMT_DATE_TIME.format(j.at)}. Logging out deletes it.` : j.no || 'MCSA did not take it.'}</span>
          <button type="button" class="lk-btn ghost wide" onclick={() => void take(j)}>{j.no === undefined ? 'Take it back' : words(j) && back ? 'Put it back in the box' : 'OK, remove it'}<span class="vh">: {j.what}</span></button>
        </li>
      {/each}
    </ul>
    {#if list.some((j) => j.no === undefined)}<button type="button" class="lk-btn wide" aria-disabled={busy} onclick={() => void now()}>{busy ? 'Sending…' : 'Send what waits'}</button>{/if}
  {/if}
</section>

<style>
  .waiting { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .none { display: contents; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); font-weight: 700; overflow-wrap: anywhere; }
  p:focus { outline: none; } p:empty { display: none; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-top: 1px solid var(--t-line); overflow-wrap: anywhere; font-size: calc(16px * var(--lk-a)); }
  .words { white-space: pre-wrap; }
  .small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
