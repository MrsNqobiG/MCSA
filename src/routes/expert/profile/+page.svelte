<!-- N49 "My profile" (L1148): what men see before they book, as they see it, then the parts a professional can change. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const now = $derived(data.now), typed = $derived(form && 'typed' in form ? form.typed : null);
  // bound, not written between the tags: words typed before the page's script is ready are kept (as on /moderate)
  let how = $state(untrack(() => typed?.how ?? data.now?.how ?? ''));
  const picked = $derived(typed ?? now);
</script>

<svelte:head><title>My profile · Expert</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="N49">
    <h1>My profile</h1>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    {#if form && 'saved' in form}<p class="said" role="status">Saved. This is what men see now.</p>{/if}
    {#if now}
      <section class="lk-card seen" aria-labelledby="n49-seen">
        <p class="kicker" id="n49-seen">What men see</p>
        <h2>{data.handle}</h2>
        <p>{now.profession}. Verified by a person.</p>
        <p>{now.how || 'You haven\'t written how you work yet. Men see a short line from MCSA instead.'}</p>
        <p class="small">Speaks {now.languages.join(', ') || 'no language picked yet'} · {now.modes.join(', ')}</p>
      </section>
      <form method="POST">
        <label class="top" for="how">How I work</label>
        <p class="small" id="how-help">In your own words, 400 letters or fewer. No phone number, link or email address, and no promise about how it will turn out.</p>
        <textarea id="how" name="how" rows="5" maxlength="400" aria-describedby="how-help" bind:value={how}></textarea>
        <fieldset><legend>Languages I work in</legend>
          {#each [...new Set([...data.languages, ...now.languages])] as l (l)}<label><input type="checkbox" name="languages" value={l} checked={picked?.languages.includes(l)} /> {l}</label>{/each}</fieldset>
        <fieldset><legend>Ways to talk I offer</legend>
          {#each data.modes as m (m)}<label><input type="checkbox" name="modes" value={m} checked={picked?.modes.includes(m)} /> {m}</label>{/each}</fieldset>
        <p class="small">Sessions already asked for or confirmed don't change.</p>
        <button class="lk-btn wide">Save my profile</button>
      </form>
    {:else}<p>Your details aren't on file, so there is nothing to show yet. Tell an administrator.</p>{/if}
    <section>
      <h2>What stays as it is</h2>
      <p>A person checked your profession, your registration and your papers, so they can't be changed here. If one of them has changed, tell an administrator.</p>
      <p>Men never see your registration number or your papers. There are no public ratings and no "most booked" lists.</p>
    </section>
    <p><a class="back" href="/expert/hours" data-sveltekit-reload>My hours</a></p>
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); overflow-wrap: anywhere; }
  .seen { margin: 12px 0 0; padding: 18px 20px; display: grid; gap: 8px; }
  .seen p { overflow-wrap: anywhere; }
  .kicker { font: 700 calc(11px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); }
  form { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .top { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; min-height: 130px; padding: 12px 14px; resize: vertical; font: inherit; }
  fieldset { margin: 6px 0 0; padding: 14px 0 0; border: 0; border-top: 1px solid var(--lk-hair); display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, calc(130px * var(--lk-a))), 1fr)); gap: 0 12px; }
  legend { float: left; width: 100%; grid-column: 1 / -1; padding: 0; font-weight: 700; }
  fieldset label { display: flex; align-items: center; gap: 10px; min-height: 48px; cursor: pointer; }
  input { width: 22px; height: 22px; min-height: 0; margin: 0; flex: none; accent-color: var(--t-accent); }
  section { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
  .said { font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
