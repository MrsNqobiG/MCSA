<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import PartnerFacts from '$lib/PartnerFacts.svelte';
  import { STATE } from '$lib/partner-says';
  import { STATE as LESSON } from '$lib/lesson-says';
  let { data, form } = $props();
  const p = $derived(data.p), writing = $derived(p?.status === 'draft' || p?.status === 'returned');
  const DID: Record<string, string> = { joined: 'You are in. Start with what men will read.', saved: 'Saved. Men do not see it yet.', signed: 'Signed. Thank you.', read: 'Thank you for reading it.', sent: 'Sent. An admin checks it. You get a notice in the app.', back: 'It is off the list. Change it, then send it again.', gone: 'The lesson is deleted.' };
  const times = (n: number | null) => (n === null ? `Opened fewer than ${data.fewest} times in ${data.days} days.` : `Opened ${n} times in ${data.days} days.`);
</script>

<!-- CP-05 A partner's own page, and the steps of N123 (F268). ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>My partner page</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="CP-05">
  <h1>{p?.name ?? 'My partner page'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !p}<p class="box" role="alert">Your page could not be loaded. Open it again in a moment.</p>
  {:else}
    <p data-state={p.status}>{STATE[p.status]}.</p>
    {#if p.note && (p.status === 'returned' || p.status === 'off')}<div class="box"><b>From the admins</b><p class="msg">{p.note}</p></div>{/if}
    {#if p.status === 'off'}<p>You can’t send it again by yourself. <a href="/settings/contact?partner={encodeURIComponent(p.name)}">Write to the team</a> if you think this is wrong.</p>{/if}
    {#if writing}
      <h2>Before men can see it</h2>
      <ul class="rows">
        <li><a class="back" href="/partner/listing">What men will read</a><span>{data.ready ? 'Done' : 'Not done yet'}</span></li>
        <li><a class="back" href="/partner/agreement">How partners work here</a><span>{p.agreed ? 'Signed' : 'Not signed yet'}</span></li>
        <li><a class="back" href="/partner/training">When a man is not well</a><span>{p.trained ? 'Read' : 'Not read yet'}</span></li>
      </ul>
      {#if data.ready && p.agreed && p.trained}<form method="POST" action="?/send"><input type="hidden" name="version" value={p.version} /><button>Send it to the admins</button></form>
      {:else}<p>When all three are done, you can send it to the admins.</p>{/if}
    {/if}
    <h2>Your listing</h2>
    <PartnerFacts {p} />
    {#if p.status === 'live' || p.status === 'waiting'}
      {#if p.status === 'live'}{#if data.seen.length}<p>{times(data.seen[0])}</p>{/if}<p>You see totals only, never who opened it.</p>{/if}
      <form method="POST" action="?/back" class="fields"><p>{p.status === 'live' ? 'To change it you take it off first. Men stop seeing it and your lessons until an admin has checked it again.' : 'You can still take it back to change it.'}</p><button class="ghost">{p.status === 'live' ? 'Take it off, to change it' : 'Take it back, to change it'}</button></form>
    {/if}
    <h2>Your lessons</h2>
    {#if data.lessons === null}<p class="box" role="alert">Your lessons could not be loaded. Open this page again in a moment.</p>
    {:else if data.lessons.length}<ul class="rows">{#each data.lessons as l (l.id)}<li id="l-{l.id}"><a class="back" href="/partner/lessons/{l.id}">{l.title}</a><span>{LESSON[l.status]}.{l.status === 'live' ? ` ${times(l.n)}` : ''}</span></li>{/each}</ul>
      {#if data.next}<a class="back" href="/partner?pages={data.next}#l-{data.lessons.at(-1)?.id}">Show older lessons</a>{/if}
    {:else}<p>None yet.</p>{/if}
    {#if p.status === 'live'}<form method="POST" action="?/lesson" class="fields"><label>Name of a new lesson<input name="title" required maxlength={data.most.title} value={form && 'title' in form ? form.title : ''} /></label><button class="ghost">Start the lesson</button></form>
    {:else}<p>You can write a lesson when your listing is live. Men see your lessons only while it is.</p>{/if}
    <h2>Keep at hand</h2>
    <ul class="rows">
      <li><a class="back" href="/worried">I’m worried about him</a></li>
      {#if !writing}<li><a class="back" href="/partner/agreement">How partners work here</a></li><li><a class="back" href="/partner/training">When a man is not well</a></li>{/if}
    </ul>
  {/if}
  <a class="back" href="/">Go to the app</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 6px 0; gap: 0; }
  input:not([type='hidden']) { width: 100%; box-sizing: border-box; }
</style>
