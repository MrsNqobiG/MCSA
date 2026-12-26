<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MS-20 "Ask for a second look". F5 (22 Dec 2026): real, POST /api/notices/[id]/second-look. One tap is enough; the answers are
     optional. A heavy-words check is not a decision against him, so it has no notice and never comes here. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import cfg from '../../../../config/moderation.v0.json';
  import { whyNot } from '$lib/post-client';
  import { askSecondLook, canAsk, headline, loadNotice } from '$lib/notices-client';

  let got = $state<Awaited<ReturnType<typeof loadNotice>> | null>(null);
  let picked: string[] = $state([]);
  let note = $state('');
  let error = $state('');
  let sending = $state(false);
  async function load() { got = null; got = await loadNotice(fetch, page.url.searchParams.get('notice')); }
  onMount(() => { void load(); });
  const toggle = (r: string) => { picked = picked.includes(r) ? picked.filter((x) => x !== r) : [...picked, r]; };

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (sending || got?.state !== 'ok') return;
    sending = true; error = '';
    const id = got.notice.id, r = await askSecondLook(fetch, id, picked, note);
    if (r.ok || r.reason === 'already_asked') { // a send whose answer was lost, sent again, is still one request
      await goto(`/appeals/outcome?notice=${id}`);
      toast(r.ok ? 'Sent. Another moderator will look again.' : 'You already asked for this one.', { kind: 'done' });
      return;
    }
    error = whyNot('Your request was not sent. It is still here.', r.reason);
    sending = false;
  }
</script>

<svelte:head><title>Ask for a second look · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="appeal-new lk-open" data-screen-code="MS-20" data-state={got?.state ?? 'loading'}>
    <h1>Ask for a second look</h1>
    {#if got?.state === 'ok'}
      {#if canAsk(got.notice)}
        <p class="lede">{headline(got.notice)}. A moderator who didn't make this decision will read it again and tell you the answer and why.</p>
        <form class="panel" onsubmit={submit} novalidate>
          <fieldset>
            <legend>Why? (you can skip this)</legend>
            <div class="chips">{#each cfg.secondLookAnswers as r (r)}<button type="button" class="chip" aria-pressed={picked.includes(r)} onclick={() => toggle(r)}>{r}</button>{/each}</div>
          </fieldset>
          <Field bind:value={note} name="lookNote" label="Anything else? (you can skip this)" hint="Only the moderators read it." multiline maxlength={400}/>
          {#if error}<p class="err" role="alert">{error}</p>{/if}
          <button type="submit" class="lk-btn wide" disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
        </form>
      {:else}
        <p class="lede">{got.notice.secondLook ? 'You already asked for a second look at this one.' : 'This decision is over, so there is nothing left to change.'}</p>
        {#if got.notice.secondLook}<a class="lk-btn wide" href="/appeals/outcome?notice={got.notice.id}">See where it is</a>{/if}
      {/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this decision" retry={load}/>
    {/if}
    <a class="lk-btn ghost wide" href="/messages/notices">Back to Staff notices</a>
  </main>
</LookPage>
<Toaster/>

<style>
  .appeal-new { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 14px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-direction: column; gap: 8px; }
  .chip { min-height: 48px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--t-text); }
  .chip[aria-pressed='true']::after { content: ' (picked)'; font-weight: 400; }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
</style>
