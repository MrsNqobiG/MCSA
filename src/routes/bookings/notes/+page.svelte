<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import NoteView from '$lib/NoteView.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const kept = (id: string) => {
    const f = form as { ref?: string; words?: string } | null; // what he typed comes back beside the note it was about
    return f?.ref === id ? (f.words ?? '') : '';
  };
</script>

<!-- F352: Notes about my sessions, the man's side of PR-26, PR-29 and PR-30. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Server-only (csr = false). -->
<svelte:head><title>Notes about my sessions</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-state={data.state}>
  <h1>Notes about my sessions</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.done}<p class="box" role="status">{data.done}</p>{/if}
  {#if data.state === 'signed_out'}<p>Sign in to see what is kept about your sessions.</p><a class="back" href="/signin">Sign in</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>{data.yes ? 'You said yes to notes' : 'May they keep notes?'}</h2>
    <p>{data.consent.wording}</p>
    {#if data.yes}<form method="POST" action="?/agree"><button name="yes" value="no" class="ghost">Stop: no more notes</button></form>
    {:else}<p>You can say no. You still get your session, and help stays open to you.</p><form method="POST" action="?/agree"><button name="yes" value="yes">{data.consent.yes}</button></form>{/if}

    <h2>What is kept</h2>
    {#if !data.list.length}<p>No professional has written a note about you here.</p>{/if}
    {#each data.list as p (p.ref)}
      <section>
        <h3>{p.pro ?? 'A professional who has left MCSA'}</h3>
        <p>{p.signed === 1 ? '1 signed note' : `${p.signed} signed notes`}{p.draft ? ', and one still being written' : ''}.</p>
        {#if !p.here}<p data-left>{p.pro ? `${p.pro} is not with MCSA now, so` : 'So'} nobody can answer you here{p.asked ? `, though you asked on ${WHEN.format(p.asked)}` : ''}. {p.signed > p.notes.length ? 'If you want your notes, or one is wrong,' : 'If one is wrong,'} <a href="/settings/contact">write to the team</a>.</p>
        {:else if p.asked}<p>You asked for them on {WHEN.format(p.asked)}. No answer yet. If it takes long, <a href="/settings/contact">write to the team</a>.</p>
        {:else if p.signed > p.notes.length}<form method="POST" action="?/ask"><input type="hidden" name="ref" value={p.ref} /><button class="ghost" aria-label="Ask {p.pro ?? 'the professional'} for my notes">Ask for my notes</button></form>{/if}
        {#each p.notes as n (n.id)}
          <details><summary>Read the note of {WHEN.format(n.at)}</summary>
            <NoteView note={n.note} />
            {#if n.fixAsked}<p>You said something here is wrong. {p.here ? 'No answer yet.' : 'There was no answer.'}</p>
            {:else if p.here}<form method="POST" action="?/wrong" class="fields"><input type="hidden" name="ref" value={n.id} /><label for="w-{n.id}">Is something wrong? Say what.</label><textarea id="w-{n.id}" name="words" rows="3" maxlength={data.most} required>{kept(n.id)}</textarea><button class="ghost">Send it to them</button></form>{/if}
          </details>
        {/each}
      </section>
    {/each}
    <p>A note can say things about your health. If somebody else can see your screen, read it later.</p>
  {/if}
  <a class="back" href="/bookings">My bookings</a>
</main>

<style>
  section { border-top: 1px solid var(--line); padding-top: 12px; display: flex; flex-direction: column; gap: 10px; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 700; }
  p a { color: var(--ink); }
</style>
