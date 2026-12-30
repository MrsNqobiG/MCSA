<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string) => FMT_DATE_TIME.format(new Date(s));
  const WHAT = { distress_queue: 'opened the distress queue', lockdown: 'read a claimed ticket during a lockdown' };
  const times = (n: number) => (n === 1 ? 'once' : `${n} times`);
</script>

<!-- AD-04 Break-glass record (F192). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Opened when normally closed</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="AD-04">
  <h1>Opened when normally closed</h1>
  <p>Admins don't read the distress queue in their normal work, and during a lockdown nobody reads tickets. When it has to happen it is written down here, and a different admin looks at it within {data.hours} hours.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !form && data.did}<p class="box" role="status">Saved. This one has been looked at.</p>{/if}
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>To look at</h2>
    {#if data.open.length}<ul class="rows">{#each data.open as u (u.key)}<li data-use={u.key}>
      <h3>{u.role} {u.mark} {WHAT[u.kind]} {times(u.count)}</h3>
      <p>{u.count === 1 ? at(u.last) : `First ${at(u.first)}, last ${at(u.last)}`}.{#if u.late} <b>Waiting for more than {data.hours} hours.</b>{/if}</p>
      {#if u.kind === 'distress_queue'}<p>{u.reasons.length ? 'Why, in his words:' : 'He gave no reason.'}</p>{#if u.reasons.length}<ul class="plain">{#each u.reasons as r (r)}<li>{r}</li>{/each}{#if u.moreReasons}<li>And {u.moreReasons} other {u.moreReasons === 1 ? 'reason' : 'reasons'}, from earlier visits.</li>{/if}</ul>{/if}
      {:else}<p>The lockdown allows this for one ticket he has already claimed. He is not asked to write why.</p>{/if}
      {#if u.mine}<p>This was you. A different admin must look at it.</p>
      {:else}<form method="POST" class="fields">
        <input type="hidden" name="key" value={u.key} /><input type="hidden" name="upto" value={u.upto} />
        <label>What you found (the other admins can read this)<input name="note" required maxlength="300" value={form?.kept?.key === u.key ? form.kept.note : ''} /></label>
        <button aria-label="I have looked at this: {u.role} {u.mark}">I have looked at this</button></form>{/if}
    </li>{/each}</ul>{:else}<p>Nothing is waiting to be looked at.</p>{/if}

    <h2>Looked at</h2>
    {#if data.before.length}<ul class="rows">{#each data.before as l, i (i)}<li>
      <h3>{l.mark} {WHAT[l.kind]} {times(l.uses)}</h3>
      <p>Looked at {at(l.at)} by {l.by ?? 'an admin whose account is gone'}: {l.note}</p>
    </li>{/each}</ul>{:else}<p>Nothing yet.</p>{/if}
    <p>People are shown as marks. A mark is the same person each time. To find out who it is, two admins must agree.</p>
    <a class="back" href="/admin/approvals">Find out whose mark it is</a>
  {/if}
  <a class="back" href="/admin/log">Read the log</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows > li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
</style>
