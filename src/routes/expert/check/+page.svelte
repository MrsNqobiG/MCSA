<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const c = $derived(data.check), at = (s: string) => FMT_DATE_TIME.format(new Date(s));
  const more = $derived(!!c && c.status === 'pending' && !c.sentAt && c.answer?.decision === 'more_info');
  const waits = $derived(c?.status === 'pending' && !!c.sentAt);
  const PAPER = { certificate: 'Professional certificate', id_document: 'ID document', proof_of_practice: 'Proof of practice' };
</script>

<!-- X-38 (F235): the waiting room, once his file is sent. PR-03 More information needed, PR-04 Not verified, and appeal (F195). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your check</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code={waits ? 'X-38' : more ? 'PR-03' : 'PR-04'} data-check={more ? 'more' : (c?.status ?? 'none')}>
  <h1>{more ? 'We need something more' : c?.status === 'declined' ? 'You are not verified' : c?.status === 'verified' ? 'You are verified' : waits ? 'We are glad you want to join' : 'Your check'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !form && data.asked && c?.look === 'waiting'}<p class="box" role="status">Sent. Somebody who did not say no reads your file again.</p>{/if}
  {#if data.down || !c}<p class="box" role="alert">Your check could not be loaded. Open this page again in a moment.</p>
  {:else if c.status === 'verified'}
    <p>A person checked your file{c.answer ? ` on ${at(c.answer.at)}` : ''}. To change a checked detail, write to the team.</p>
    <a class="back" href="/expert">Open the expert view</a>
  {:else if more || c.status === 'declined'}
    <p>A person looked at your file{c.answer ? ` on ${at(c.answer.at)}` : ''}{more ? ' and can\'t decide yet.' : ' and could not confirm it.'}</p>
    <h2>{more ? 'What is missing' : 'Why'}</h2>
    <p class="box" data-to-him>{c.answer?.toHim ?? 'No reason was written down. Ask the team.'}</p>
    <a class="go" href="/?screen=pro2">{more ? 'Add it and send your file again' : 'Change your papers and send your file again'}</a>
    {#if !more && c.look === 'can_ask'}
      <h2>Do you think this is wrong?</h2>
      <p>Somebody else reads your file from the start. You can ask once.</p>
      <form method="POST" class="fields"><label>What should they know? (optional)<textarea name="words" rows="4" maxlength={data.most}>{form?.words ?? ''}</textarea></label><button>Ask for a second look</button></form>
    {:else if !more && c.look === 'used'}<p>Your second look is done, and it was a no again. You can still add papers and send your file again.</p>{/if}
  {:else if c.look === 'waiting'}
    <p>You asked for a second look. Somebody who did not say no reads your file. You are told when they decide.</p>
  {:else if c.sentAt}
    <p>Men here need people like you. You sent your file on {at(c.sentAt)}, and it is waiting for a person to check it. We can't say yet how long that takes.</p>
    <h2>What happens now</h2>
    <ol class="steps"><li>A person reads your papers.</li><li>They phone your council with your registration number.</li><li>They decide. You are told in the app, and you can read the answer on this page.</li></ol>
    <h2>While you wait</h2>
    <a class="back" href="/expert/tour">Take a tour with made-up posts</a>
    <a class="back" href="/settings/about">Read about MCSA</a>
    <p>You can't read what the men write until your check is done.</p>
  {:else}
    <p>You have not sent your file yet.{c.missing.length ? ' These papers are still missing:' : ' All your papers are here.'}</p>
    {#if c.missing.length}<ul class="plain">{#each c.missing as m (m)}<li>{PAPER[m]}</li>{/each}</ul>{/if}
    <a class="go" href="/?screen=pro2">Add your papers and send your file</a>
  {/if}
  <a class="back" href="/expert/notice">What is written down about you</a>
  <a class="back" href="/expert/agreement">How professionals work here</a>
  <a class="back" href="/settings/contact">Ask the team a question</a>
  {#if c && c.status !== 'verified'}<a class="back" href="/?screen=privacy">Close my account</a>{/if}
  {#if c?.status === 'verified'}<a class="back" href="/">Back to the app</a>{/if}
</main>

<style>
  .steps { padding-left: 22px; display: flex; flex-direction: column; gap: 8px; }
  .go { display: inline-flex; align-items: center; min-height: 48px; color: var(--ink); font-weight: 700; }
</style>
