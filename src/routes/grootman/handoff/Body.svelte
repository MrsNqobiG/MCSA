<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- GM-25 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>If he is in danger</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="GM-25">
  <h1>You don't carry this alone</h1>
  <p>If his life is in danger now, call. MCSA can't send help unless he says where he is.</p>
  <PlainNumbersBlock heading="In danger now? Call." showCopy={false} />

  <h2>1. Point him to Help</h2>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.sent}<p class="box" role="status">Sent to your messages with him. We don't know if he has read it.</p>{/if}
  {#if data.on && data.men.length}
    <p>He gets these words from you: <q>{data.message}</q></p>
    <form method="POST" class="fields">
      <input type="hidden" name="ref" value={data.ref} />
      <fieldset><legend>Who is it for?</legend>{#each data.men as m (m.id)}<label><input type="radio" name="man" value={m.id} required /> {m.handle}</label>{/each}</fieldset>
      <button>Send him this message</button>
    </form>
  {:else}<p>Tell him: tap Help, then "I'm not safe". {data.on ? '' : 'The ready-made message is switched off until a clinician signs it.'}</p>{/if}

  <h2>2. He won't, or he can't</h2>
  <p>Tell the on-call team. A professional takes it from there.</p>
  <a class="back" href="/worried?from=grootman">I'm worried about him</a>
  <a class="back" href="/grootman/handoff/after">Afterwards: something for you</a>
  <a class="back" href="/grootman">Back to the men you walk with</a>
</main>
