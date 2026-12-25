<!-- GM-35 Step back (F151): what happens to his men comes first, then one tap. No reason is asked, and nothing makes him feel bad for it. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  const title = $derived(data.back?.done ? 'You stepped back' : data.back ? 'You are stepping back' : 'Step back');
  const n = (x: number, one: string, more: string) => `${x} ${x === 1 ? one : more}`;
  const send = () => { busy = true; return async ({ update }: { update: () => Promise<void> }) => { await update(); busy = false; }; };
</script>

<svelte:head><title>Step back · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-35" data-stage={data.back?.done ? 'done' : data.back ? 'window' : data.walked ? 'before' : 'none'}>
  <h1>{title}</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if data.back?.done}
    <p>Thank you for every man you walked with. The team doesn't ask you to walk with anyone.</p>
    {#if data.did?.men}
      <section class="lk-card lk-pad" aria-labelledby="gs-d" data-screen-code="N106">
        <h2 id="gs-d">What you did</h2>
        <ul>
          <li>You walked with {n(data.did.men, 'man', 'men')}.</li>
          {#if data.did.goals}<li>You co-signed {n(data.did.goals, 'goal', 'goals')}.</li>{/if}
          {#if data.did.tasks}<li>You stood by for {n(data.did.tasks, 'task', 'tasks')} a man got done.</li>{/if}
        </ul>
        <p>Only you see this.</p>
      </section>
    {/if}
    <p>Anything we could do better? <a class="line" href="/settings/contact?about=grootman">Tell us, if you want to</a></p>
    <p>The door stays open. If you want to walk with men again, say so here. You start with nobody, and nothing starts unless you say yes to a man.</p>
    <form method="POST" action="?/undo" use:enhance={send}><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'I can walk with men again'}</button></form>
  {:else if data.back}
    <p>It happens on {WHEN.format(new Date(data.back.on))}. Until then nothing changes for your men, and you can undo it.</p>
    <form method="POST" action="?/undo" use:enhance={send}><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Undo it'}</button></form>
  {:else if data.walked}
    <p>You can stop being a grootman whenever you want. Nobody asks you why.</p>
    <section class="lk-card lk-pad" aria-labelledby="gs-m">
      <h2 id="gs-m">What happens to your men</h2>
      <ul>
        {#if data.men}<li>The team sees today that you are going, and who walks with you, so they can speak to your men first.</li>{/if}
        <li>You have {data.hours} hours to change your mind. {data.men ? 'Your men are not told before that.' : ''}</li>
        {#if data.men}<li>Then you no longer walk together. Each man is told that you stepped back, that it is not about him, and how to ask for another grootman.</li>{/if}
        <li>Nobody new is suggested to you from now on.</li>
      </ul>
    </section>
    <form method="POST" action="?/go" use:enhance={send}><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Step back'}</button></form>
    <p>Need a rest, not an end? <a class="line" href="/grootman/break">Take a break</a></p>
  {:else}
    <p role="status">You don't walk with anyone, so there is nothing to step back from.</p>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .page { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  p .line { display: flex; }
  .err { font-weight: 700; }
  section, h2 { margin: 0; }
  ul { margin: 8px 0 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
