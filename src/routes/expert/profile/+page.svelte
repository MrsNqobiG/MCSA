<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const kept = $derived(form && 'kept' in form ? form.kept : undefined);
  const p = $derived(kept ?? data.now); // what he typed is never lost to an error
</script>

<!-- N49 Professional profile editor, in part (F167). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>What men read about you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N49">
  <h1>What men read about you</h1>
  {#if form?.message}<p class="box" role={'saved' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down || !p}
    <p class="box" role="alert">Your profile could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>As a man sees it</h2>
    <section class="box" aria-label="As a man sees it" data-preview>
      <h3>{data.name?.state === 'shown' ? data.name.name : data.handle}</h3>
      <p>{data.now?.profession}, checked by a person</p>
      <p>{data.now?.bio || 'You have not written anything about yourself yet.'}</p>
      {#if data.now?.how}<p><b>How he works:</b> {data.now.how}</p>{/if}
      <p>Speaks {data.now?.languages.join(', ') || 'no language picked'}. Sessions by {data.now?.modes.join(', ').toLowerCase()}.</p>
      {#if data.now?.topics.length}<p data-topics><b>Can help with:</b> {data.topics.filter((t) => data.now?.topics.includes(t.id)).map((t) => t.label).join(', ')}</p>{/if}
    </section>
    {#if data.name}<p><a href="/expert/profile/name">Your name and council</a>: {{ shown: 'men see them.', waiting: 'a person checks them now.', back: 'a person wrote you a note.', none: 'men see only your handle.' }[data.name.state]}</p>{/if}
    <p>Your profession and registration number can't be changed here: a person checked them. If one is wrong, <a href="/settings/contact">write to the team</a>.</p>
    <form method="POST" class="fields">
      <label>About you<textarea name="bio" rows="5" maxlength={data.most}>{p.bio}</textarea></label>
      <label>How you work<textarea name="how" rows="4" maxlength={data.most}>{p.how}</textarea></label>
      <p>At most {data.most} letters each. No phone number, link or other app, and never anything about a man you have seen.</p>
      <fieldset><legend>Languages you work in</legend>{#each data.all as l (l)}<label class="tick"><input type="checkbox" name="lang" value={l} checked={p.languages.includes(l)} /> {l}</label>{/each}</fieldset>
      <fieldset><legend>How you hold sessions</legend>{#each ['Call', 'Video', 'Text'] as m (m)}<label class="tick"><input type="checkbox" name="mode" value={m} checked={p.modes.includes(m)} /> {m}</label>{/each}
        <p>Sessions already agreed stay as they are.</p></fieldset>
      <fieldset><legend>What you can help with</legend><p>Tick only what you are trained to help with, {data.mostTopics} at most. None is fine. Men see it, and can look for it.</p>
        {#each data.topics as t (t.id)}<label class="tick"><input type="checkbox" name="topic" value={t.id} checked={p.topics.includes(t.id)} /> {t.label}</label>{/each}
        <p>Suicide is not here: a man thinking of it goes to Help at once.</p></fieldset>
      <button>Save</button>
    </form>
    <p>What men say about a session is read by MCSA staff only.</p>
  {/if}
  <a class="back" href="/expert/lessons">My lessons</a>
  <a class="back" href="/expert/talks">Live talks</a>
  <a class="back" href="/expert/thanks">Thanks and your numbers</a>
  <a class="back" href="/expert/edits">Earlier versions you asked for</a>
  <a class="back" href="/expert/reports">Reports about you</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 6px; }
  textarea { padding: 10px 12px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
