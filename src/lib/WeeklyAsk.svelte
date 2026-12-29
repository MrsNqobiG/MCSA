<!-- BM-09 "Ask my grootman to check in weekly" (F435, Δ135). ⟦COPY-UNREVIEWED⟧ His own tap. The grootman sees the day the Plan started and the days
     ticked, never its name. While it is on, a new tick is sent when the page has signal; it never holds up the tick itself. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { send } from '$lib/recovered-client';
  import type { PlanNews } from '$lib/plan-news';
  let { news, plan, days, keepRef, again }: {
    news: PlanNews; plan: { ref?: string; created: number; status: string }; days: number;
    /** the random number that ties this Plan to what is sent, kept with the Plan before anything leaves the phone; null: it could not be kept */
    keepRef: () => Promise<string | null>; again: () => Promise<void>;
  } = $props();
  const on = $derived(news.weekly?.find((w) => w.ref === plan.ref));
  let busy = $state(false), wrong = $state(''), sent = $state<number | null>(null);
  const started = () => { const d = new Date(plan.created); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const put = (ref: string, first: boolean) => send(fetch, 'POST', '/api/cosign/weekly', { ref, started: started(), days, first });
  const WHY: Record<string, string> = { no_grootman: 'You have no grootman right now, so there is nobody to ask.', too_many: 'You asked him about ten Plans already. Stop one first.', rate_limited: 'That was a lot at once. Try again in ten minutes.' };

  async function ask() {
    busy = true; wrong = '';
    const ref = await keepRef(), r = ref ? await put(ref, true) : null;
    if (r?.ok) await again(); else wrong = WHY[r?.reason ?? ''] ?? 'That did not send. He was not asked. Try again when you have signal.';
    busy = false;
  }
  async function stop() {
    busy = true; wrong = '';
    const r = await send(fetch, 'DELETE', `/api/cosign/${on!.id}`);
    if (r.ok || r.reason === 'not_found') await again(); else wrong = 'That did not stop. He still sees it. Try again when you have signal.';
    busy = false;
  }
  // a tick made since he last saw the number. It is sent once for each new number; without signal it waits for the next time the page asks for news
  $effect(() => {
    const o = on, n = days;
    if (o && n !== o.days) untrack(() => { if (sent === n) return; sent = n; void put(o.ref, false).then((r) => { if (r.ok || r.reason === 'not_asked') void again(); else sent = null; }); });
  });
</script>

{#if news.grootman && (on || plan.status === 'active')}
  <section class="lk-card lk-pad" aria-labelledby="wa-h" data-weekly={on ? 'on' : 'off'}>
    <h2 id="wa-h">A weekly check-in</h2>
    {#if on}
      <p role="status">You asked {news.grootman} to check in with you every week. He sees the day this Plan started, and {on.days === 1 ? '1 ticked day' : `${on.days} ticked days`}.</p>
      <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={stop}>Stop asking him</button>
    {:else}
      <p>Ask {news.grootman} to check in with you every week? He sees that you started a Plan, the day you started, and how many days you ticked. Not its name, a step, or anything you wrote.</p>
      <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={ask}>{busy ? 'One moment…' : 'Ask him to check in weekly'}</button>
    {/if}
    {#if news.grootmanAway}<p class="meta">He can't walk with you right now. He sees it when he is back.</p>{/if}
    {#if wrong}<p class="err" role="alert">{wrong}</p>{/if}
  </section>
{/if}

<style>
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  p { margin: 0 0 12px; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .meta { margin: 8px 0 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .err { margin: 8px 0 0; font-weight: 700; }
</style>
