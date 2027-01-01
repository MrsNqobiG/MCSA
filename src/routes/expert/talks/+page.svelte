<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import { TALK } from '$lib/talk-says';
  let { data, form } = $props();
  const off = $derived(form && 'off' in form ? form.off : undefined);
  const act = (what: string) => (data.pages > 1 ? `?pages=${data.pages}&/${what}` : `?/${what}`); // a no keeps the longer list open (F494)
  const typed = $derived((form && 'typed' in form ? form.typed : {}) as Record<string, string>);
  const DID: Record<string, string> = { sent: 'Sent. An admin gives it a time.', back: 'Taken back. The talk is gone.', off: 'Called off. The men who said they were coming, or sent a question, are told.' };
</script>

{#snippet pick(name: string, ask: string, ways: [string, string][])}
  <fieldset><legend>{ask}</legend>{#each ways as [v, w] (v)}<label class="tick"><input type="radio" {name} value={v} required checked={typed[name] === v} /> {w}</label>{/each}</fieldset>
{/snippet}

<!-- PR-39 Host a live talk (F246). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Live talks</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-39">
  <h1>Live talks</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>Offer a talk to all men. An admin sets the time and the page where men join, and it shows under Events.</p>
  {#if data.down}<p class="box" role="alert">Your talks could not be loaded. Open this page again in a moment.</p>
  {:else if data.talks.length}<ul class="rows">{#each data.talks as t (t.id)}<li id="t-{t.id}" data-talk={t.title}>
      {#if t.event}<a href="/events/on/{t.event}">{t.title}</a>{:else}<b>{t.title}</b>{/if}
      <span>{TALK[t.state]}. {WHEN.format(new Date(t.from))}, {t.minutes} minutes.</span>
      {#if t.event && t.questions && t.state !== 'off'}<a href="/expert/talks/{t.event}">Questions for {t.title}</a>{/if}
      {#if t.note}<span>“{t.note}”</span>{/if}
      {#if t.state === 'proposed' || t.state === 'returned'}<form method="POST" action={act('back')}><input type="hidden" name="id" value={t.id} /><button class="ghost">Take back {t.title}</button></form>
      {:else if t.state === 'scheduled' || t.state === 'live'}<details open={off?.id === t.id}><summary>Call it off</summary><form method="POST" action={act('back')} class="fields"><input type="hidden" name="id" value={t.id} /><label>Why (the men read this)<input name="why" required minlength="3" maxlength="200" value={off?.id === t.id ? off.why : ''} /></label><button>Call off {t.title}</button></form></details>{/if}
    </li>{/each}</ul>
    {#if data.next}<a class="back" href="/expert/talks?pages={data.next}#t-{data.talks.at(-1)?.id}">Show older ones</a>{/if}
  {:else}<p>No talks yet.</p>{/if}

  <h2>Offer a talk</h2>
  <form method="POST" action={act('propose')} class="fields">
    <label>Name<input name="title" required maxlength="80" value={typed.title ?? ''} /></label>
    <label>What it is about<textarea name="about" required maxlength="800" rows="5" value={typed.about ?? ''}></textarea></label>
    <label>Day and time (South African time)<input type="datetime-local" name="from" required value={typed.from ?? ''} /></label>
    <label>How many minutes<input type="number" name="minutes" inputmode="numeric" required min="15" max="180" value={typed.minutes ?? '45'} /></label>
    {@render pick('kind', 'Voice or video?', [['audio', 'Voice only (uses less data)'], ['video', 'Video']])}
    <label>How a man who can’t hear follows it<input name="wordsPlan" required maxlength="300" value={typed.wordsPlan ?? ''} /></label>
    <p>For example: captions while you talk, or a written copy the same day. Men read these words.</p>
    {@render pick('questions', 'May men ask questions?', [['yes', 'Yes. A moderator reads each one before you see it'], ['no', 'No']])}
    {@render pick('mayRecord', 'May it be recorded?', [['yes', 'Yes, me only, for men who miss it'], ['no', 'No']])}
    <p>Only you may be recorded, never the men: not their names, faces, voices or questions. Men are told before they join.</p>
    <button>Send it to an admin</button>
  </form>
  <a class="back" href="/expert/profile">Your profile</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; margin: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; display: flex; flex-direction: column; gap: 6px; padding: 12px 0; overflow-wrap: anywhere; }
  .rows a { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; color: var(--ink); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
  input:not([type='radio']), textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
