<script lang="ts">
  // K1 — the kit's proof page (demo builds only): every kit part once, in the approved look, under the real headers.
  import HelpLink from '$lib/HelpLink.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import '$lib/look/look.css';
  import { Sheet, ConfirmDialog, Picker, Toggle, Field, SubmitButton, Toaster, toast } from '$lib/look/kit/index.js';
  import Tabs from '$lib/look/kit/Tabs.svelte';
  import Menu from '$lib/look/kit/Menu.svelte';
  import { kitForm } from '$lib/look/kit/form.js';
  import i18n from '../../../../config/i18n.v0.json';
  let { data } = $props();

  // the form's first value only: Superforms keeps it in step after each post itself
  // svelte-ignore state_referenced_locally
  const { form, errors, enhance, submitting } = kitForm(data.form, { onDone: () => toast('Saved. Demo only: nothing is stored.', { kind: 'done' }) });
  const langs = i18n.locales.map((l) => ({ value: l.bcp47, label: l.id === 'EN' ? 'English' : l.id }));
  let sheet = $state(false);
  let confirm = $state(false);
  let quiet = $state(true);
  const btnState = $derived($submitting ? 'waiting' : 'idle');
  const errs = $derived($errors as Record<string, string[] | undefined>);
</script>

<svelte:head><title>Kit · Showcase · Men's Conference SA</title></svelte:head>

<HelpLink />
<div class="phone lk lk-page" data-kit-proof>
  <main>
    <p class="lk-label">Demo build · the kit</p>
    <h1>Every part, once</h1>
    <p class="sub">Behaviour from a tested library, look from our own tokens. Nothing on this page saves anything.</p>

    <h2>Sheet and dialog</h2>
    <button class="lk-btn wide" onclick={() => (sheet = true)}>Open a sheet</button>
    <button class="lk-btn ghost wide" onclick={() => (confirm = true)}>Delete a draft</button>
    <Sheet bind:open={sheet} title="Room rules" description="What this room asks of every man in it.">
      <p>Speak for yourself. Keep what's said here, here.</p>
      <button class="lk-btn wide" onclick={() => (sheet = false)}>Got it</button>
    </Sheet>
    <ConfirmDialog bind:open={confirm} title="Delete this draft?" description="It can't be brought back." confirm="Delete draft" cancel="Keep it" onconfirm={() => toast('Draft deleted', { kind: 'done' })} />

    <h2>Tabs</h2>
    <Tabs label="Rooms" tabs={[{ value: 'mine', label: 'My rooms' }, { value: 'all', label: 'All rooms' }]}>
      {#snippet panel(v)}<p class="sub">{v === 'mine' ? 'Rooms you have joined show here.' : 'Every open room shows here.'}</p>{/snippet}
    </Tabs>

    <h2>Menu</h2>
    <div><Menu label="More for this post" items={[
      { label: 'Save post', icon: 'bookmark', onselect: () => toast('Saved', { kind: 'done' }) },
      { label: 'Copy link', icon: 'link', onselect: () => toast('Link copied', { kind: 'done' }) },
      'sep',
      { label: 'Report post', icon: 'flag', danger: true, onselect: () => toast('Report sent to the moderators', { kind: 'done' }) }
    ]} /></div>

    <h2>Setting</h2>
    <Toggle bind:checked={quiet} label="Quiet hours" detail="No notifications from 22:00 to 06:00." />

    <h2>Form</h2>
    <form class="lk-form" method="POST" use:enhance novalidate>
      <Field label="Handle" name="handle" bind:value={$form.handle} error={errs.handle?.[0]} hint="What the brothers see. Never your real name." autocomplete="off" />
      <Picker label="Language" name="language" bind:value={$form.language} items={langs} error={errs.language?.[0]} />
      <Field label="About you (optional)" name="about" bind:value={$form.about} error={errs.about?.[0]} multiline maxlength={280} />
      <SubmitButton label="Save profile" waiting="Saving…" done="Saved" state={btnState} />
    </form>

    <h2>Icons</h2>
    <p class="sub icons">{#each ['heart-handshake', 'calendar-check', 'lock', 'eye-off', 'languages', 'graduation-cap', 'megaphone', 'handshake'] as n (n)}<Icon name={n} />{/each}</p>
  </main>
</div>
<Toaster />

<style>
  .icons { display: flex; flex-wrap: wrap; gap: 14px; color: var(--t-text); }
</style>
