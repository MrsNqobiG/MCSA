<!-- Batch 05 · N7 Start a Fireside (request) [B as button; flow P].
     Built with LookPage and the kit (kitForm, Field, Picker, SubmitButton, Toaster, toast, Icon).
     Drops "Who would hold it?" (Δ077: staff assign a room moderator). Enforces life-and-interest names (Δ138).
     Reviewed 19 Dec: the form now files a real request through the server action (requestFireside, L613); "Sent" shows
     only when the server says so. The status of his own requests comes from the server, never from the address bar.
     The plain-text localStorage draft was removed: the form posts without JavaScript and keeps his words on any error. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Picker, SubmitButton, Toaster } from '$lib/look/kit/index.js';
  import { invalidateAll } from '$app/navigation';
  import { checkNow, NO_ANSWER } from '$lib/keep-words.js';
  import { kitForm } from '$lib/look/kit/form.js';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';
  import i18nCfg from '../../../../config/i18n.v0.json';

  let { data, form: action } = $props();
  const copy = FIRESIDES_CHALLENGES_CONFIG.n7;

  let offline = $state(false), noAnswer = $state('');

  // Superforms owns the form store after initial hydration (matches showcase/kit pattern).
  // svelte-ignore state_referenced_locally
  const { form, errors, enhance, submitting } = kitForm(data.form, { onNoAnswer: () => { noAnswer = NO_ANSWER; } });
  const errs = $derived($errors as Record<string, string[] | undefined>);
  const sent = $derived((action as { sent?: boolean } | null)?.sent === true);
  const failure = $derived($submitting ? '' : noAnswer || ((action as { message?: string } | null)?.message ?? ''));
  $effect(() => { if ($submitting) noAnswer = ''; });
  let said = $state<HTMLElement>();
  let was = false;
  /** the button he pressed is far below the line. Safari's engine puts the focus there and leaves the page where it was, so the page is brought there too */
  const toLine = () => void tick().then(() => { if (!failure) return; said?.focus({ preventScroll: true }); said?.scrollIntoView({ block: 'center' }); });
  $effect(() => { const now = $submitting; if (was && !now) toLine(); was = now; });
  $effect(() => { if (failure === NO_ANSWER) toLine(); });
  const btnState = $derived($submitting ? 'waiting' : sent ? 'done' : 'idle');
  type Req = { id: string; name: string; status: string; reason: string | null; roomId: string | null };
  const requests = $derived((data.requests ?? null) as Req[] | null);

  const languageItems = i18nCfg.locales.map((l) => {
    const label = l.id === 'EN' ? 'English' : l.id;
    return { value: label, label };
  });

  onMount(() => {
    offline = navigator.onLine === false;
  });

  const statusWords = (s: string) => (s === 'requested' ? 'Waiting for an answer' : s === 'approved' ? 'Approved: it is open' : s === 'declined' ? 'Not opened this time' : s);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="req" data-screen-code="N7">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon name="info" size={18}/></span>
      <span>{copy.nameRuleNote}</span>
    </p>

    {#if offline}
      <p class="notice" role="status">{copy.offlineNote}</p>
    {/if}

    {#if !data.signedIn}
      <p class="notice" role="status" data-request-status="signed-out">Sign in first to send a Fireside request.</p>
      <a class="lk-btn wide" href="/signin">Sign in</a>
    {/if}

    {#if sent}
      <section class="panel" role="status" aria-live="polite" data-request-status="pending">
        <p><strong>{copy.pendingNotice}</strong></p>
        <a class="lk-btn wide" href="/?screen=rooms">Back to the Firesides</a>
      </section>
      <HeavyOffer text={`${$form.name}\n${$form.purpose}`} verb={null}/>
    {:else if data.signedIn}
      {#if failure}
        <p class="err" role="alert" tabindex="-1" bind:this={said} data-request-status="failed">{failure}</p>
        {#if noAnswer}<button type="button" class="lk-btn wide" onclick={() => void checkNow((line) => { noAnswer = line; }, async () => { await invalidateAll(); return data.requests !== null; })}>Check now</button>{/if}
      {/if}
      <form class="lk-form panel" method="POST" use:enhance novalidate>
        <Field bind:value={$form.name} error={errs.name?.[0]} hint={copy.nameHint} label={copy.nameLabel} maxlength={40} name="name" required={true}/>

        <Field bind:value={$form.purpose} error={errs.purpose?.[0]} hint={copy.purposeHint} label={copy.purposeLabel} maxlength={280} multiline={true} name="purpose" required={true}/>
        <HeavyOffer text={`${$form.name}\n${$form.purpose}`} verb="send"/>

        <Picker bind:value={$form.language} error={errs.language?.[0]} items={languageItems} label={copy.languageLabel} name="language" required={true}/>

        <SubmitButton done="Sent" label={copy.submitLabel} state={btnState} waiting={copy.submittingLabel}/>
      </form>
    {/if}

    {#if requests && requests.length}
      <section class="panel" aria-labelledby="n7-mine-h">
        <h2 id="n7-mine-h">Your requests</h2>
        <ul class="mine">
          {#each requests as r (r.id)}
            <li data-request-id={r.id}>
              {#if r.status === 'approved' && r.roomId}<a href="/?screen=room&room={r.roomId}">{r.name}</a>{:else}<strong>{r.name}</strong>{/if} · {statusWords(r.status)}
              {#if r.status === 'declined' && r.reason}<span class="meta"> · Reason: {r.reason}</span>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {:else if requests === null && data.signedIn}
      <p class="notice" role="status">Your earlier requests could not be loaded right now.</p>
    {/if}

    <p class="small"><a href="/?screen=rooms">Back to the Firesides</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .req { display: flex; flex-direction: column; gap: var(--rel-md); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .mine { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: calc(14.5px * var(--lk-a)); }
  .meta { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  :is(.small, .mine) a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
