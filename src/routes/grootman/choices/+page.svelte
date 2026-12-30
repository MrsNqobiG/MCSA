<!-- X-36 Role consents for a grootman (F404). Each is off until he says yes, and a no is never shown to anybody. The words are the
     staff's own. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false), lost = $state(false);
  const send: SubmitFunction = () => { busy = true; lost = false; return async ({ result, update }) => { if (result.type === 'error') lost = true; else await update({ reset: false }); busy = false; }; };
</script>

<svelte:head><title>Your choices · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="choices" data-screen-code="X-36">
  <h1>Your choices</h1>
  {#if data.down}<p role="alert">MCSA didn't answer. Open this page again in a moment.</p>
  {:else if !data.his}<p role="status">You don't walk with anyone as a grootman now, so there is nothing to choose here.</p>
  {:else}
    <p>Saying no changes nothing about how you walk with your men. Nobody is shown that you said no. You can change this at any time.</p>
    <form method="POST" use:enhance={send}>
      {#each data.choices as c (c.id)}
        <input type="hidden" name="words_{c.id}" value={c.wording} />
        <label><input type="checkbox" name={c.id} value="yes" checked={c.yes} aria-describedby="w-{c.id}" /> {c.title}</label>
        <p id="w-{c.id}">{c.words}</p>
        {#if c.at}<p>You said {c.yes ? 'yes' : 'no'} on <time datetime={c.at}>{WHEN.format(new Date(c.at))}</time>.</p>{/if}
        {#if c.id === 'flexes' && c.yes}<p><a href="/grootman/flexes">Your team's board</a></p>{/if}
      {/each}
      <button class="lk-btn wide" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
    <p role={lost || (form && 'message' in form) ? 'alert' : 'status'} class="said">{busy ? '' : lost ? "MCSA didn't answer, so this may not have been saved. Try again when you have signal." : form && 'message' in form ? form.message : form?.saved ? 'Saved.' : ''}</p>
    <p><a href="/grootman/comfort">Make it work for you</a></p>
  {/if}
  <p><a href={data.his ? '/grootman' : '/'}>{data.his ? 'Your men' : 'Back to the app'}</a></p>
</main>
</LookPage>

<style>
  .choices, form { display: flex; flex-direction: column; gap: 14px; }
  form { margin: 0; }
  p, label { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  label { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 700; }
  label input { width: 24px; height: 24px; flex: none; }
  .said { font-weight: 700; }
</style>
