<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const act = (what: string) => (data.pages > 1 ? `?pages=${data.pages}&/${what}` : `?/${what}`); // a no keeps the longer list open (F494)
  const DID: Record<string, string> = { planned: 'Men can see it under Events now. The professional is told.', back: 'Sent back with your note.' };
  /** the time he offered, as the picker wants it: South African time */
  const asked = (iso: string) => new Date(Date.parse(iso) + 2 * 3_600_000).toISOString().slice(0, 16);
</script>

<!-- PR-39, staff side: Live talks to plan (F246). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Live talks to plan</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-39-STAFF">
  <h1>Live talks to plan</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>MCSA does not carry the talk itself. You make the page where men join, and put its link here.</p>
  {#if data.down}<p class="box" role="alert">The talks could not be loaded. Open this page again in a moment.</p>
  {:else}{#each data.talks as t (t.id)}
    {@const typed = form?.typed?.id === t.id ? form.typed : null}
    <section id="t-{t.id}" data-talk={t.title} aria-label={t.title}>
      <h2>{t.title}</h2>
      <p class="say">{t.about}</p>
      <ul><li>Offered by {t.by}, for {WHEN.format(new Date(t.from))}, {t.minutes} minutes.</li><li>{t.kind}.</li><li>For a man who can’t hear: {t.wordsPlan}</li><li>{t.questions ? 'Men may ask questions: a moderator must be there to read each one first.' : 'No questions.'}</li><li>{t.mayRecord ? 'He may be recorded, never the men. Set the website up so that only he is.' : 'It may not be recorded.'}</li></ul>
      <form method="POST" action={act('plan')} class="fields"><input type="hidden" name="id" value={t.id} />
        <label>Starts (South African time)<input type="datetime-local" name="from" required value={typed?.from || asked(t.from)} /></label>
        <label>The page where men join<input type="url" name="join" required maxlength="300" placeholder="https://" value={typed?.join ?? ''} /></label><button>Show {t.title} to men</button></form>
      <details open={Boolean(typed?.note)}><summary>Send it back</summary><form method="POST" action={act('back')} class="fields"><input type="hidden" name="id" value={t.id} /><label>What must change<textarea name="note" rows="3" required maxlength="1000" value={typed?.note ?? ''}></textarea></label><button class="ghost">Send back {t.title}</button></form></details>
    </section>
  {:else}<p>Nothing is waiting.</p>{/each}
    {#if data.next}<a class="back" href="/admin/talks?pages={data.next}#t-{data.talks.at(-1)?.id}">Show more</a>{/if}{/if}
  <p>To call one off after it is planned, open Events.</p>
  <a class="back" href="/admin/events">Events</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  section { border-bottom: 1px solid var(--line); padding-bottom: 12px; overflow-wrap: anywhere; }
  .say { white-space: pre-line; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
  input:not([type='hidden']), textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
</style>
