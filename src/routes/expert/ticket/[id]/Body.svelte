<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import { ago } from '$lib/ago.js';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const t = $derived(data.t);
  const time = (d: string | Date) => new Date(d).toLocaleTimeString('en-ZA', { timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  const ROUTE = {
    messages: 'He can be reached by messages in MCSA. You may write first.',
    did_not_ask: 'He did not ask for this himself, so there are no messages with him here. Do not write to him without his yes.',
    no_name: 'He sent this without his name. You cannot reach him from here.',
    deleted: 'He deleted his account. His request stayed with the team without his name. You can read what was written, but no message can reach him here.'
  };
</script>

<!-- N43, PR-09 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>A request you hold</title><script src="/renew-by.js" defer></script></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N43">
  <h1>{t.tier ? `Tier ${t.tier}` : 'Unassessed'} request</h1>
  <p>It came in {ago(+new Date(t.since), data.now)}. {t.contact ? 'First contact is recorded.' : 'No contact is recorded yet.'}</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.done}<p class="box" role="status">{form.done}</p>{/if}

  <section class="fields" data-screen-code="PR-09" aria-labelledby="keep-h">
    <h2 id="keep-h">Keep it yours</h2>
    {#if t.renewBy}
      <p><b>Renew by {time(t.renewBy)}.</b> <span data-renew-by={new Date(t.renewBy).toISOString()} data-now={data.now}></span></p>
      <p>If you don't, it returns to the queue so he isn't left waiting.</p>
    {:else}<p>This one does not run out. It is yours until you hand it over or give it back.</p>{/if}
    <form method="POST" action="?/progress" class="row">
      {#if t.contact}<button name="kind" value="still_with_him">Still with him</button>
      {:else}<button name="kind" value="contact">First contact made</button><button name="kind" value="still_with_him" class="ghost">Still with him</button>{/if}
    </form>
  </section>

  <h2>Reaching him</h2>
  <p>{ROUTE[t.route]}</p>
  {#if t.route === 'messages'}
    {#if t.heEnded}<p class="box">He closed the conversation. If he writes again, you can answer.</p>{/if}
    <a class="back" href="/expert/care/{t.id}">Open the messages with him</a>
  {:else if t.route === 'deleted'}<a class="back" href="/expert/care/{t.id}">Read what was written</a>
  {/if}

  {#if t.handedNote}
    <h2>Handed to you at {time(t.handedNote.at)}</h2>
    {#if form?.note}<p class="msg box">{form.note}</p>
    {:else}
      <form method="POST" action="?/note" class="fields">
        <label>Why do you need to read the handover note? (logged)<input name="why" required maxlength="200" /></label>
        <button class="ghost">Read the note</button>
      </form>
    {/if}
  {/if}

  <h2>Your part is ending</h2>
  {#if t.offered}<p class="box">You asked another professional to take over at {time(t.offered.at)}. There is no yes yet: he is still yours.</p>{/if}
  <a class="back" href="/expert/ticket/{t.id}/end">Hand over or close</a>
  <a class="back" href="/expert">Back to the queue</a>
</main>
