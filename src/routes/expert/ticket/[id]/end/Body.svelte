<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
  const kept = (which: string) => (form && 'which' in form && form.which === which ? form.note : '');
</script>

<!-- PR-18 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. Nothing here says he was told: he is not. -->
<svelte:head><title>Hand over or close</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-18">
  <h1>Hand over or close</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}

  <h2>Hand him over</h2>
  <p>He stays yours until the other professional says yes. He is not told that someone else takes over: he sees "On-call professional", whoever writes.</p>
  {#if data.offered}
    <p class="box" role="status">You asked another professional. There is no yes yet, so he is still yours. Keep renewing.</p>
    <form method="POST" action="?/takeBack"><button class="ghost">Take it back</button></form>
  {:else if !data.others.length}
    <p class="box">Nobody else on call can take him now. Stay with him if you can. If you can't, give him back below.</p>
  {:else}
    <form method="POST" action="?/handOver" class="fields">
      <fieldset>
        <legend>Who takes over? On call now</legend>
        {#each data.others as o (o.id)}<label class="pick"><input type="radio" name="to" value={o.id} required checked={form && 'to' in form && form.to === o.id} /> {o.handle}</label>{/each}
      </fieldset>
      <label>What must they know? (kept with the request)<textarea name="note" rows="4" maxlength={data.maxLetters} required>{kept('handOver')}</textarea></label>
      <button>Ask them to take over</button>
    </form>
  {/if}

  <h2>Give him back to the queue</h2>
  <p>{data.others.length ? 'Only if you can\'t stay with him. He waits for the others again, and the on-call team is alerted.' : 'Only if you can\'t stay with him. Nobody else is on call to take him now, so he waits until someone is.'} He gets no message, but his page will say that no professional has his request.</p>
  <form method="POST" action="?/giveBack"><button class="ghost">Give him back</button></form>

  <h2>Close the request</h2>
  {#if data.closeOn}
    <p>Only when he no longer needs the on-call team. If he writes again, it opens again.</p>
    <form method="POST" action="?/close" class="fields">
      <fieldset>
        <legend>What happened?</legend>
        {#each data.outcomes as o (o.id)}<label class="pick"><input type="radio" name="outcome" value={o.id} required checked={form && 'outcome' in form && form.outcome === o.id} /> {o.label}</label>{/each}
      </fieldset>
      <label>Note (kept with the request)<textarea name="note" rows="3" maxlength={data.maxLetters} required>{kept('close')}</textarea></label>
      <button class="ghost">Close the request</button>
    </form>
  {:else}
    <p class="box">Switched off until a clinician has said when a request is finished. Stay with him, or hand him over.</p>
  {/if}
  <a class="back" href="/expert/ticket/{data.id}">Back to the request</a>
</main>
