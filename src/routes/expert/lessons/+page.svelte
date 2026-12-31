<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import KeptForm from '$lib/KeptForm.svelte';
  import { enhance } from '$lib/enhance';
  import { STATE } from '$lib/lesson-says';
  let { data, form } = $props();
  let keeper = $state<KeptForm>(); // F503
  const DID: Record<string, string> = { yes: 'Your yes is saved. An admin looks at it next.', back: 'Sent back with your note.', gone: 'The lesson is deleted.' };
</script>

<!-- PR-36 My lessons (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). -->
<svelte:head><title>My lessons</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-36">
  <h1>My lessons</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>Short lessons men read in Better Man. Another professional looks at each one, then an admin publishes it.</p>
  {#if data.down}<p class="box" role="alert">Your lessons could not be loaded. Open this page again in a moment.</p>
  {:else if data.mine.length}<ul class="rows">{#each data.mine as l (l.id)}<li id="l-{l.id}"><a href="/expert/lessons/{l.id}">{l.title}</a><span>{STATE[l.status]}.</span></li>{/each}</ul>
    {#if data.moreMine}<a class="back" href="/expert/lessons?pages={data.moreMine}#l-{data.mine.at(-1)?.id}">Show older ones</a>{/if}
  {:else}<p>Nothing written yet.</p>{/if}

  <form method="POST" action="?/start" use:enhance={(i) => keeper?.send(i)} class="fields">
    <KeptForm bind:this={keeper} form="lesson:new" version={0} />
    <label>Name of a new lesson<input name="title" maxlength={data.most} required value={form?.title ?? ''} /></label>
    <button>Start a lesson</button>
  </form>
  <a class="back" href="/expert/lessons/from-paper" data-sveltekit-reload>Start from a paper you wrote</a>

  <h2>Waiting for a second look</h2>
  {#if data.down}<p>This part could not be loaded.</p>
  {:else if data.toLook.length}<ul class="rows">{#each data.toLook as l (l.id)}<li id="l-{l.id}"><a href="/expert/lessons/{l.id}">{l.title}</a><span>Written by {l.author}.</span></li>{/each}</ul>
    {#if data.moreToLook}<a class="back" href="/expert/lessons?pages={data.moreToLook}#l-{data.toLook.at(-1)?.id}">Show more that wait</a>{/if}
  {:else}<p>No lesson by somebody else is waiting.</p>{/if}
  <a class="back" href="/expert/profile">Your profile</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; display: flex; flex-direction: column; overflow-wrap: anywhere; }
  .rows a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--ink); }
  input { width: 100%; box-sizing: border-box; }
</style>
