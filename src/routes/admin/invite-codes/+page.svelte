<!-- ON-31, the staff side (L1114). Codes are shown once, right after they are made. Who used one is not kept. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const codes = $derived(form && 'codes' in form ? (form.codes ?? []) : []);
</script>

<svelte:head><title>Invites · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<PlainForms />
<main class="desk" data-screen-code="AD-INVITES">
  <h1>Invites</h1>
  <p class="lede">Each code lets one man in, once. We don't keep who used it. MCSA is open for testing, so nobody needs one yet.</p>
  {#if form?.message}<p role="status">{form.message}</p>{/if}
  {#if codes.length}
    <section aria-labelledby="inv-new">
      <h2 id="inv-new">Copy these now</h2>
      <p>We keep no copy, so they can't be shown again. Send each link to one man.</p>
      <ol>{#each codes as c (c)}<li><b>{c}</b><span>{page.url.origin}/welcome/invite#{c}</span></li>{/each}</ol>
    </section>
  {/if}
  <section aria-labelledby="inv-make">
    <h2 id="inv-make">Make codes</h2>
    <form method="POST" action="?/make">
      <input type="hidden" name="ref" value={data.ref} />
      <label for="inv-label">Who they are for</label>
      <input id="inv-label" name="label" maxlength="60" autocomplete="off" required aria-describedby="inv-hint" />
      <p id="inv-hint" class="lk-meta">A group, for example "Conference attendees". Never one man's name.</p>
      <label for="inv-count">How many, up to 100</label>
      <input id="inv-count" name="count" type="number" min="1" max="100" value="10" required />
      <button class="lk-btn">Make codes</button>
    </form>
  </section>
  <section aria-labelledby="inv-made">
    <h2 id="inv-made">Made so far</h2>
    {#if data.batches.length}
      <ul>{#each data.batches as b (b.batch)}
        <li><p><b>{b.label}</b></p><p class="lk-meta">{b.made} · {b.used} used, {b.left} left</p>
          {#if b.left}<form method="POST" action="?/cancel"><input type="hidden" name="batch" value={b.batch} /><button class="lk-btn ghost" aria-label="Take back the unused codes for {b.label}, {b.made}">Take back the unused</button></form>{/if}</li>
      {/each}</ul>
    {:else}<p>None yet.</p>{/if}
  </section>
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  p { margin: 0; overflow-wrap: anywhere; }
  section, form { display: flex; flex-direction: column; gap: 10px; }
  section { margin-top: 24px; }
  h2, ul, ol { margin: 0; }
  label { font-weight: 700; }
  input:not([type='hidden']) { width: 100%; box-sizing: border-box; min-height: 48px; padding: 0 12px; border: 1px solid var(--t-text); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: inherit; }
  ul, ol { list-style: none; padding: 0; }
  li { padding: 12px 0; border-top: 1px solid var(--t-line); display: flex; flex-direction: column; gap: 6px; overflow-wrap: anywhere; }
  ol b { font-size: 18px; letter-spacing: .06em; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
