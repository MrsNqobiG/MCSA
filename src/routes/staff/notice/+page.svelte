<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const r = $derived(data.read);
</script>

<!-- MD-01 Staff notice (F180). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>What is written down about you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-01">
  <h1>What is written down about you</h1>
  <p>For everybody who works here. This tells you what MCSA keeps. It does not ask you to agree to anything.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if r && !r.current}
    <div class="box" role="status"><b>What changed since you read it</b>{#each r.changed as c (c)}<p>{c}</p>{:else}<p>Some words are different. Please read it again.</p>{/each}</div>
  {/if}
  {#each data.notice.items as i (i.what)}
    <h2>{i.what}</h2>
    <p>{i.kept}</p>
    <p><b>Who can see it:</b> {i.who}</p>
    <p><b>How long:</b> {i.long}</p>
  {/each}
  <h2>Your rights</h2>
  {#each data.notice.rights as t (t)}<p>{t}</p>{/each}
  <a class="back" href="/staff/record">My record</a>
  <a class="back" href="/staff/choices">Your choices</a>
  <a class="back" href="/staff/watch">What the system watches you for</a>
  <a class="back" href="/settings/contact">Ask for a correction, or write to us</a>
  <a class="back" href="/?screen=privacy">The privacy centre</a>
  {#if data.down}<p class="box" role="alert">MCSA could not check if you have read this. Open the page again in a moment.</p>
  {:else if r?.current}<p class="box" role="status">You read this on <time datetime={r.at}>{WHEN.format(new Date(r.at))}</time>.</p>
  {:else}<form method="POST"><input type="hidden" name="wording" value={data.wording} /><p>This needs signal to be written down.</p><button>I have read this</button></form>{/if}
  <a class="back" href={data.desk}>Back to your desk</a>
</main>
