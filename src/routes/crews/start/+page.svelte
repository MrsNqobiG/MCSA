<!-- N88 Start a crew. F7 (22 Dec 2026): real, POST /api/crews. A moderator must agree to hold it. Choosing a grootman or a
     rotating trained member as guide waits for the grootman approval (CLAUDE.md section 12.6), so no choice is offered yet.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import CrewPicks from '$lib/look/CrewPicks.svelte';
  import { Field, Toggle } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { askForCrew, crewWhyNot, type Picks } from '$lib/crews-client';

  const c = CREWS_COMMUNITY.crews;
  let picks = $state<Picks>({ theme: '', language: '', time: '', province: null });
  let name = $state(''), extra = $state('');
  let agreed = $state(false);
  let nameError = $state(''), error = $state(''), busy = $state(false), sent = $state(false), mounted = $state(false);
  onMount(() => { mounted = true; });
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    nameError = name.trim().length < 3 ? 'Give your crew a name first.' : '';
    error = picks.theme && picks.language && picks.time ? '' : 'Pick a theme, a language and a time first.';
    if (!nameError && !error && !agreed) error = 'Say yes to the charter first.';
    if (nameError || error) return;
    busy = true;
    const r = await askForCrew(fetch, { ...picks, name: name.trim(), extraLine: extra.trim() || undefined, agreed: true });
    if (r.ok) sent = true;
    else if (r.reason === 'bad_name') nameError = 'Use 3 to 40 letters, numbers or spaces for the name.';
    else if (r.reason === 'too_many_open') error = 'You already have a crew waiting for a moderator. It is under My crew.';
    else error = crewWhyNot('Your crew was not sent. It is still here.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Start a crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="start-crew lk-open" data-screen-code="N88" data-sent={sent}>
    <h1>Start a crew</h1>
    <p class="lede">A moderator reads this first. If he agrees to hold the crew, it opens and you are in it.</p>
    {#if sent}
      <section class="panel" role="status"><h2>Sent</h2><p>Your crew is waiting for a moderator. You get a notification when he has decided.</p><a class="lk-btn wide" href="/crews">Back to My crew</a></section>
      <HeavyOffer text={`${name}\n${extra}`} verb={null}/>
    {:else}
      <form class="lk-form panel" onsubmit={submit} novalidate>
        <Field name="crewName" label="Crew name" hint="No real names. Other men will see it." maxlength={40} required error={nameError || undefined} bind:value={name}/>
        <CrewPicks bind:picks/>
        <Field name="extraLine" label="One more line for the charter (optional)" hint="Every crew has the same charter. You can add one line." maxlength={200} multiline bind:value={extra}/>
        <HeavyOffer text={`${name}\n${extra}`} verb="send"/>
        <h2>The charter</h2>
        <ul class="rules">{#each c.charterRules as r (r)}<li class:plain={/crisis/i.test(r)}>{r}</li>{/each}</ul>
        <Toggle label="I agree to the charter" bind:checked={agreed}/>
        {#if error}<p class="err" role="alert">{error}</p>{/if}
        <button type="submit" class="lk-btn wide" disabled={!mounted || busy}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    {/if}
    <p class="small"><a href="/crews">Back to My crew</a></p>
  </main>
</LookPage>

<style>
  .start-crew { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  /* what he says yes to, in the same lines as on the charter page */
  .rules { margin: 0; padding: 0; list-style: none; }
  .rules li { padding: 12px 0; font: 500 min(calc(23px * var(--lk-a)), 11.5vw) / 1.2 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  /* L1540: this rule says where help is, so it keeps the plain font and size (supervisor, 30 Dec) */
  .rules li.plain { font: 400 calc(15px * var(--lk-a)) / 1.5 var(--lk-body); }
  .rules li + li { border-top: 1px solid var(--lk-hair); }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
