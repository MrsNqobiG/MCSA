<!-- F43 (N79, X-03) What this phone still has to send. It names each thing and when, never the words. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { mark, onlyFor } from '$lib/message-store';
  import { read } from '$lib/recovered-client';
  import { look, sendNow, type Item } from '$lib/waiting-list';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading'), items = $state<Item[]>([]), who = $state('');
  let part = $state(false), busy = $state(false), said = $state(''), line = $state<HTMLElement>();
  /** not where all of it is only waiting to be deleted: he said no to that, and signal changes nothing */
  const toGo = $derived(items.some((i) => !i.held));
  const can = $derived(items.some((i) => i.key.startsWith('m') && !i.no));
  const out = () => view === 'signed_out'; // asked afresh each time: the answer can come while the phone is being read
  async function show() {
    if (out()) return;
    const w = await look().catch(() => null);
    if (out()) return; // the answer "nobody is signed in" came while the phone was being read: a look started earlier must not put the list back
    items = w?.items ?? []; part = w?.part ?? true; who = w?.who || who;
    view = part && !items.length ? 'error' : 'ok';
  }
  async function start() {
    view = 'loading'; said = '';
    const at = mark();
    await show();
    const r = await read(fetch, '/api/dm/receipts'); // who is here? another man's things are never listed for him
    if (r.state === 'ok') await onlyFor(String(r.body.me), at).catch(() => {}); else if (r.state === 'signed_out') { await onlyFor(null).catch(() => {}); items = []; view = 'signed_out'; return; } else return;
    await show();
  }
  /** nothing is left: did it go, or did a log-out or another man's sign-in take it? */
  async function went(was: string, at: string | null) {
    const r = await read(fetch, '/api/dm/receipts');
    return r.state === 'ok' && String(r.body.me) === was && mark() === at;
  }
  async function send(tapped: boolean) {
    if (busy) return;
    busy = true; said = '';
    const before = items.length, was = who, at = mark();
    const why = await sendNow(fetch, who).catch(() => '');
    await show();
    const sure = items.length > 0 || await went(was, at);
    busy = false;
    if (view !== 'ok') return;
    said = why === 'signed_out' ? 'You are signed out here. Sign in again and they go.' : !sure ? "These are no longer on this phone. We can't say if they were sent." : !items.length ? 'Everything went.' : items.length < before ? 'Some went. The rest is still here.' : 'Nothing went yet. It is all still on this phone.';
    if (tapped) setTimeout(() => line?.focus()); // the button he pressed may be gone
  }
  onMount(() => {
    void start();
    const back = () => { if (can) void send(false); };
    const again = () => { if (!busy && !document.hidden && view !== 'loading') void show(); }; // sent from another page, or by the app itself
    const on = [['online', back], ['mcsa:sent', again], ['pageshow', again]] as const;
    for (const [e, f] of on) addEventListener(e, f);
    document.addEventListener('visibilitychange', again);
    return () => { for (const [e, f] of on) removeEventListener(e, f); document.removeEventListener('visibilitychange', again); };
  });
</script>

<svelte:head><title>Waiting on this phone · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="waits" data-screen-code="N79" data-state={view}>
    <h1>Waiting on this phone</h1>
    {#if view === 'error'}
      <p role="status">This phone's storage didn't answer, so we can't say what is waiting.</p>
      <button class="lk-btn wide" onclick={() => void start()}>Try again</button>
    {:else if view !== 'ok'}<PageState state={view} what="what is waiting on this phone" retry={() => void start()} />
    {:else if !items.length}
      <p data-empty><Icon name="check" size={20} /> Nothing is waiting on this phone.</p>
    {:else}
      {#if toGo}<p>These are waiting on this phone. MCSA may not have them yet.</p>{/if}
      <ul>
        {#each items as i (i.key)}
          <li class:help={i.help}>
            <strong>{i.what}</strong>
            {#if i.help}<span>We can't tell yet if anybody has seen it. Please use a number now. It may be waiting for your answer: open Home and we will ask you.</span><a class="go" href="/help">See the help numbers</a>{/if}
            {#if i.held}<span>We couldn't delete it from this phone yet. We won't send it. If you want a person now, please use a number.</span><a class="go" href="/help">See the help numbers</a>{/if}
            <span class="lk-meta"><Icon name={i.no ? 'info' : 'cloud'} size={14} /> {i.no ? 'MCSA did not take it' : i.held ? 'Waiting to be deleted' : 'Waiting on this phone'}{i.at ? ` · saved ${FMT_DATE_TIME.format(i.at)}` : ''}</span>
            {#if i.href}<a class="go" href={i.href} data-sveltekit-reload={i.href.startsWith('/?') || undefined}>{i.open}<span class="vh">: {i.what}</span></a>{/if}
          </li>
        {/each}
      </ul>
      {#if part}<p>Some of what waits can't be read just now, so this list may be short.</p>{/if}
      {#if can}<button class="lk-btn wide" aria-disabled={busy} onclick={() => void send(true)}>{busy ? 'Sending…' : 'Send now'}</button>{/if}
      <p>{#if toGo}What is here needs signal{#if items.some((i) => i.help)}, and a request for a person may also need your yes{/if}. {/if}Logging out, or somebody else signing in here, deletes it.</p>
    {/if}
    <p class="said" role="status" tabindex="-1" bind:this={line}>{said}</p>
    <p><a class="go" href="/?screen=settings" data-sveltekit-reload>Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .waits { display: flex; flex-direction: column; gap: var(--rel-md); }
  p { margin: 0; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; }
  li.help { border: 2px solid var(--t-text); }
  .said:focus { outline: none; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .go { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; font-weight: 700; }
</style>
