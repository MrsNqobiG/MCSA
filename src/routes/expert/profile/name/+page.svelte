<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const kept = $derived(form && 'kept' in form ? form.kept : undefined), now = $derived(data.now), p = $derived(kept ?? { name: data.now?.name ?? '', council: data.now?.council ?? '' });
</script>

<!-- N49 (F346). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Your name and council</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N49">
  <h1>Your name and council</h1>
  {#if form?.message}<p class="box" role={'saved' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down || !now}
    <p class="box" role="alert">This could not be loaded. Open this page again in a moment.</p>
  {:else}
    <p data-state={now.state}>{now.state === 'shown' ? `Men see your name, ${now.council} and your registration number. A person checked them.`
      : now.state === 'waiting' ? `A person checks your name against your papers first. Until then men see ${data.handle}.`
      : now.state === 'back' ? `A person could not match it. Men still see ${data.handle}.` : `Men see only ${data.handle} now. A real name and a council help a man to trust you.`}</p>
    {#if now.state === 'back'}<p class="box">They wrote: {now.toHim}</p>{/if}
    <form method="POST" action="?/ask" class="fields">
      <label>Your name, as on the council's list<input name="name" autocomplete="name" required maxlength="80" value={p.name} /></label>
      <fieldset><legend>Your council</legend>{#each data.councils as c (c)}<label class="tick"><input type="radio" name="council" value={c} required checked={p.council === c} /> {c === 'HPCSA' ? 'HPCSA (health professions)' : 'SACSSP (social workers)'}</label>{/each}</fieldset>
      <label class="tick"><input type="checkbox" name="yes" value="yes" required /> Men may see my name, my council and my registration number</label>
      <p>Everybody who uses MCSA can see it, and can write it down. You can take it back here any time.</p>
      <button>{now.state === 'none' ? 'Send it to be checked' : 'Send it again'}</button>
    </form>
    {#if now.state !== 'none'}<form method="POST" action="?/off"><button class="ghost">Take my name back</button></form>{/if}
    <h2>If a man would rather talk to a man</h2>
    <form method="POST" action="?/man" class="fields">
      <label class="tick"><input type="checkbox" name="man" value="yes" checked={now.man} /> I am a man, and men may find me by it</label>
      <p>You don't have to say. If you leave it open, nothing is said about you.</p>
      <button>Save</button>
    </form>
  {/if}
  <a class="back" href="/expert/profile">Back to what men read about you</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
