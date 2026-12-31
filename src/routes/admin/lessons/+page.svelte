<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { STATE } from '$lib/lesson-says';
  let { data } = $props();
  const DID: Record<string, string> = { yes: 'Published. Men can read it now.', back: 'Sent back with your note.', mark: 'Marked sensitive. It waits for a clinician, and men do not see it.', down: 'Taken down. Men do not see it any more.', gone: 'The lesson is deleted.' };
</script>

<!-- AD-10 Lessons to publish (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Lessons to publish</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-10">
  <h1>Lessons to publish</h1>
  {#if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>A professional who did not write it has said yes to each of these. You publish it, or send it back.</p>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.waiting.length}<ul class="rows">{#each data.waiting as l (l.id)}<li id="l-{l.id}"><a href="/admin/lessons/{l.id}">{l.title}</a><span>{l.partner ? 'From the partner' : 'Written by'} {l.author}.{l.sensitive ? ' Sensitive: it waits for a clinician.' : ''}</span></li>{/each}</ul>
      {#if data.more.waiting}<a class="back" href="/admin/lessons?pages={data.more.waiting}#l-{data.waiting.at(-1)?.id}">Show more that wait</a>{/if}{:else}<p>Nothing is waiting.</p>{/if}
    <h2>Live now</h2>
    {#if data.live.length}<ul class="rows">{#each data.live as l (l.id)}<li id="l-{l.id}"><a href="/better-man/lessons/{l.id}">{l.title}</a><span>{l.partner ? 'From the partner' : 'Written by'} {l.author}.</span><a href="/admin/lessons/{l.id}">Take down {l.title}</a></li>{/each}</ul>
      {#if data.more.live}<a class="back" href="/admin/lessons?pages={data.more.live}#l-{data.live.at(-1)?.id}">Show older ones</a>{/if}{:else}<p>None yet.</p>{/if}
    <h2>Partners' lessons on the way</h2>
    {#if data.partners.length}<ul class="rows">{#each data.partners as l (l.id)}<li id="l-{l.id}"><a href="/admin/lessons/partner/{l.id}">{l.title}</a><span>From {l.author}. {STATE[l.status]}.</span></li>{/each}</ul>
      {#if data.more.partners}<a class="back" href="/admin/lessons?pages={data.more.partners}#l-{data.partners.at(-1)?.id}">Show more from partners</a>{/if}{:else}<p>None.</p>{/if}
    <a class="back" href="/admin/lessons/partner">Add a partner's lesson</a>
  {/if}
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; display: flex; flex-direction: column; overflow-wrap: anywhere; }
  .rows a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--ink); }
</style>
