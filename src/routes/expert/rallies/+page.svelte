<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const typed = $derived((form && 'typed' in form ? form.typed : {}) as Record<string, string>);
  const DID: Record<string, string> = { pinned: 'Pinned. Men see it at the top of that Fireside.', off: 'Taken off.' };
</script>

<!-- PR-40 Rally moments and pinned resources (F261). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Rallies and pins</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-40">
  <h1>Rallies and pins</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <h2>Rallies waiting for a professional</h2>
  <p>Men are standing with a brother here, and no professional has written yet. Your words show at once, with your badge, and every man who can see the post can read them.</p>
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if data.waiting.length}<ul class="rows">{#each data.waiting as r, i (r.id)}<li data-rally={r.id}>
        <a href="/?screen=rally&post={r.id}">Answer number {i + 1}, in {r.room}</a>
        <span>Open since {WHEN.format(new Date(r.openedAt))}. {r.words === 0 ? 'Nobody has written yet.' : r.words === 1 ? 'One man has written.' : `${r.words} words from men so far.`}</span>
      </li>{/each}</ul>
    {:else}<p class="box" role="status" data-empty>No rally is waiting.</p>{/if}

    <h2>Pin a resource</h2>
    <p>One name and, if there is one, a link, at the top of an open Fireside. Don’t pin a phone number: the help numbers are checked and kept in one place.</p>
    <form method="POST" action="?/pin" class="fields">
      <label>Fireside<select name="room" required value={typed.room ?? ''}><option value="">Pick one</option>{#each data.rooms as r (r.id)}<option value={r.id}>{r.name}</option>{/each}</select></label>
      <label>Its name<input name="title" required maxlength="120" value={typed.title ?? ''} /></label>
      <label>Link (you can leave this out)<input name="url" type="url" maxlength="500" placeholder="https://" value={typed.url ?? ''} /></label>
      <button>Pin it</button>
    </form>
    {#if data.mine.length}<h2>What you pinned</h2><ul class="rows">{#each data.mine as p (p.id)}<li data-pin={p.title}>
        <span><b>{p.title}</b> in {p.room}</span>{#if p.url}<span>{p.url}</span>{/if}
        <form method="POST" action="?/unpin"><input type="hidden" name="id" value={p.id} /><button class="ghost" aria-label="Take it off: {p.title}, in {p.room}">Take it off</button></form>
      </li>{/each}</ul>{/if}
  {/if}
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; margin: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; display: flex; flex-direction: column; gap: 6px; padding: 12px 0; overflow-wrap: anywhere; }
  .rows a { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; color: var(--ink); }
  input, select { width: 100%; box-sizing: border-box; }
</style>
