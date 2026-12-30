<!-- N42 How professionals work here (F233). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ ⟦CLINICIAN-UNSIGNED⟧ words from config/pro-agreement.v0.json. Works with no code: signing and sending are plain forms. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const s = $derived(data.signed);
</script>

<svelte:head><title>How professionals work here</title></svelte:head>
<HelpLink />
<PlainForms />
<LookPage>
  <main class="n42" data-screen-code="N42">
    <h1>How professionals work here</h1>
    {#if form?.message}<p class="said" role="alert">{form.message}</p>{/if}
    {#if s && !s.current}<p class="said"><b>Some words changed since you signed.</b> {s.changed.join(' ')}</p>{/if}
    {#if !data.agreement.approved}<p>A lawyer and a clinician have not approved these words yet. Until they have, nobody takes a real shift, and you will be asked to sign again if the words change.</p>{/if}
    {#each data.agreement.cards as c, i (c.title)}
      <section aria-labelledby="c{i}"><h2 id="c{i}">{c.title}</h2>
        {#each c.lines as l (l)}<p>{l}</p>{/each}
        <ReadAloud lines={[c.title + '.', ...c.lines]} label="Read aloud" about={c.title} small />
      </section>
    {/each}
    {#if data.down}<p class="said" role="alert">MCSA could not check if you have signed. Open this page again in a moment.</p>
    {:else if s?.current}
      <p class="said" role="status">You signed this on <time datetime={s.at}>{WHEN.format(new Date(s.at))}</time>.</p>
      {#if data.next === 'send'}<form method="POST" action="?/send"><p>Your file is ready. A person reads it.</p><button class="lk-btn wide">Send my file</button></form>
      {:else if data.next === 'papers'}<a class="lk-btn wide" href="/?screen=pro2" data-sveltekit-reload>Add your papers</a>{/if}
    {:else}<form method="POST" action="?/sign"><input type="hidden" name="wording" value={data.wording} /><p>If you press Sign, you agree to work this way. Signing needs signal.</p><button class="lk-btn wide">Sign</button></form>{/if}
    <nav aria-label="More">
      <a href="/expert/notice" data-sveltekit-reload>What is written down about you</a>
      {#if data.next === 'desk'}<a href="/expert" data-sveltekit-reload>Back to the expert view</a>{:else}<a href="/expert/check" data-sveltekit-reload>Your check</a>{/if}
    </nav>
  </main>
</LookPage>

<style>
  .n42 { display: flex; flex-direction: column; gap: 16px; }
  .n42 p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  section { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 18px 0; border-bottom: 1px solid var(--t-line); }
  h2 { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .said { padding: 14px 16px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  form { display: flex; flex-direction: column; gap: 14px; }
  nav { display: flex; flex-direction: column; }
  nav a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
