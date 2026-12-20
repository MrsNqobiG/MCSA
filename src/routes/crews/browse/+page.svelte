<!-- Batch 07 · MJ-18 Browse open crews / join by code [D].
     Built with LookPage and the kit (Field, SubmitButton, EmptyState, Toaster, toast).
     No member counts shown [P]; invite codes reveal nothing about who shared them [P]; "Start one" (Δ084).
     Reviewed 19 Dec: Check code is disabled until the page's code runs (a lone field + Enter would reload the page). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { DEMO_CREWS, lookupCrewByCode } from '$lib/crews-community.js';

  const openCrews = DEMO_CREWS.filter((c) => !c.full);
  const emptyProps = { icon: 'users', text: 'No open crews listed right now. You can start one below.' };

  let value = $state('');
  let codeError = $state('');

  const codeFieldProps = $derived({
    name: 'crewCode',
    label: 'Have a crew invite code?',
    hint: 'Codes never show who shared them. Synthetic demo code: DADS-2026.',
    maxlength: 24,
    error: codeError || undefined
  });

  async function checkCode(event: SubmitEvent) {
    event.preventDefault();
    codeError = '';
    const res = lookupCrewByCode(DEMO_CREWS, value);
    if (!res.ok || !res.crew) {
      if (res.reason === 'crew_full') codeError = 'That crew is full right now. Pick another open crew or start one.';
      else if (res.reason === 'not_found') codeError = 'Code not recognised. Check the spelling and try again.';
      else codeError = 'Enter a 4 to 24 character invite code.';
      return;
    }
    toast(`Found ${res.crew.name}. Review the charter next.`, { kind: 'done' });
    await goto(`/crews/charter?crew=${encodeURIComponent(res.crew.id)}`);
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>Browse open crews · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-browse" data-screen-code="MJ-18" data-no-member-counts="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Browse open crews</h1>
    <p class="lede">Pick an open crew by theme, language, and weekly huddle time, or enter an invite code.</p>

    <form id="code" class="lk-form panel" onsubmit={checkCode} novalidate>
      <Field bind:value {...codeFieldProps}/>
      <button type="submit" class="lk-btn wide" disabled={!mounted}>Check code</button>
    </form>

    {#if openCrews.length === 0}
      <section class="panel">
        <EmptyState {...emptyProps}/>
      </section>
    {:else}
      <ul class="list" aria-label="Open crews">
        {#each openCrews as c (c.id)}
          <li class="panel highlight">
            <h2 class="cname">{c.name}{#if c.sensitive} · Sensitive{/if}</h2>
            <p class="meta">{c.themeLabel} · {c.language} · {c.time}</p>
            <p class="meta">Guide: {c.guideType}</p>
            <a class="lk-btn ghost sm" href="/crews/charter?crew={encodeURIComponent(c.id)}">
              Read charter &amp; join
            </a>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="acts">
      <a class="lk-btn wide" href="/crews/start">Start one</a>
      <a class="lk-btn ghost wide" href="/crews/join">Match me instead</a>
    </div>
  </main>
</LookPage>
<Toaster/>

<style>
  .crew-browse { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .cname { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
