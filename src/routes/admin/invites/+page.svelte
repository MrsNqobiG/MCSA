<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string) => FMT_DATE_TIME.format(new Date(s));
  const STATE = { open: 'Not used yet', used: 'Used', wrong_person: 'The person who opened it said it was not for them', taken_back: 'Taken back', over: 'Ran out' };
  const ROLE = { waiting: 'A different admin must decide about the role.', yes: 'He was given the role.', no: 'He was not given the role.' };
</script>

<!-- MD-26 Join by invite link: the admin's side (F219). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Links to join as a moderator</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-26">
  <h1>Links to join as a moderator</h1>
  <p>A moderator is screened outside the app first. Then send him a link. It works once, for {data.days} days. The link gives no role: when he says yes, a different admin still has to agree.</p>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'link' in form && form.link}
    <section class="box" role="status">
      <p><b>The link is ready. You see it only now.</b> Copy it and send it to him yourself.</p>
      <p class="link" data-link>{form.link}</p>
    </section>
  {:else if data.back && !form}<p class="box" role="status">The link is closed. Nobody can use it.</p>{/if}

  <h2>Make a link</h2>
  <form method="POST" action="?/make" class="fields">
    <label>Why he should have the role (he and the other admins can read this)<input name="reason" required maxlength={data.most} value={form && 'reason' in form ? form.reason : ''} /></label>
    <p>Don't write his real name or his number.</p>
    <button>Make a link</button>
  </form>

  <h2>Links made</h2>
  {#if !data.list}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.list.length}<ul class="rows">{#each data.list as i (i.id)}<li data-invite={i.state}>
    <h3>{STATE[i.state]}{i.who ? ` by ${i.who}` : ''}</h3>
    {#if i.role}<p>{ROLE[i.role]}</p>{/if}
    {#if i.training}<p>{i.training.signedAt ? `He signed his training ${at(i.training.signedAt)}.` : `His training: ${i.training.done} of ${data.parts} parts done. No queue is open to him yet.`}</p>
      {#if i.training.courseAt}<p>The outside course: done, written down {at(i.training.courseAt)}.</p>
      {:else}<p>The outside course: not done yet. Until then he leaves the review queue to a colleague who is on shift. If nobody else is on, it opens to him.</p>
        <form method="POST" action="?/course"><input type="hidden" name="id" value={i.training.id} /><button class="ghost" aria-label="{i.who} did the outside course">He did the outside course</button></form>{/if}{/if}
    <p>Why: {i.reason}</p>
    <p>Made by {i.by ?? 'an admin whose account is gone'}, {at(i.at)}.{i.state === 'open' ? ` It runs out ${at(i.until)}.` : ''}</p>
    {#if i.state === 'open'}<form method="POST" action="?/back"><input type="hidden" name="id" value={i.id} /><button class="ghost" aria-label="Close this link: {i.reason}">Close this link</button></form>{/if}
  </li>{/each}</ul>{:else}<p>None yet.</p>{/if}
  <a class="back" href="/admin/approvals">Things that need two admins</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  section { display: flex; flex-direction: column; gap: 8px; }
  .link { overflow-wrap: anywhere; user-select: all; }
</style>
