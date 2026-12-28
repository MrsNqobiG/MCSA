<!-- GM-27 Grootman rules (F158): only what is decided and true today, then what is not settled. "I've read them" is a record, not a test;
     a changed version asks again and says what changed. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false), lost = $state(false);
  const now = $derived(data.read?.version === data.version);
  const send: SubmitFunction = () => { busy = true; lost = false; return async ({ result, update }) => { if (result.type === 'error') lost = true; else await update(); busy = false; }; };
</script>

<svelte:head><title>Grootman rules · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="rules" data-screen-code="GM-27" data-read={now}>
  <h1>Grootman rules</h1>
  {#if data.his && data.read && !now}
    <section class="lk-card lk-pad" aria-labelledby="gr-c">
      <h2 id="gr-c">What changed</h2>
      <ul>{#each data.changed as c, i (i)}<li>{c}</li>{:else}<li>The rules are not the same as the ones you read. Please read them again.</li>{/each}</ul>
    </section>
  {/if}
  {#each data.rules as r (r.head)}
    <section><h2>{r.head}</h2><ul>{#each r.lines as l, i (i)}<li>{l}</li>{/each}</ul></section>
  {/each}
  <section class="lk-card lk-pad" aria-labelledby="gr-o">
    <h2 id="gr-o">Not settled yet</h2>
    <p>We will tell you here when these are decided.</p>
    <ul>{#each [...data.open, ...data.later] as l, i (i)}<li>{l}</li>{/each}</ul>
  </section>
  {#if lost}<p class="strong" role="alert">MCSA didn't answer, so this may not have been saved. Try again when you have signal.</p>
  {:else if form && 'message' in form}<p class="strong" role="alert">{form.message}</p>{/if}
  {#if data.his}
    {#if now && data.read}<p class="strong" role="status">You read these on {FMT_DAY.format(new Date(data.read.at))}.</p>
    {:else}<form method="POST" use:enhance={send}><input type="hidden" name="version" value={data.version} /><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : "I've read the rules"}</button></form>{/if}
    <p><a href="/grootman/record">What's recorded about you as a grootman</a></p>
    <p><a href="/grootman/choices">Your choices</a></p>
    <p><a href="/grootman">Your men</a></p>
  {:else}<p><a href="/">Back to the app</a></p>{/if}
</main>
</LookPage>

<style>
  .rules { display: flex; flex-direction: column; gap: 18px; }
  section, h2, form { margin: 0; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .strong { font-weight: 700; }
  ul { margin: 8px 0 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
