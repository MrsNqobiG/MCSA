<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-46 Hand over open work, sessions only (F182). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Sessions you can't make</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-46">
  <h1>Sessions you can't make</h1>
  {#if form?.message}<p class="box" role={form.ok ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">Your sessions could not be loaded. Open this page again in a moment.</p>
  {:else if !data.sessions.length}<p>No session is waiting for you.</p>
  {:else}
    <p>Each man is told that you can't make it and that he can pick another time or professional. You can't undo this.</p>
    <form method="POST" class="fields">
      <fieldset><legend>Which ones?</legend>
        {#each data.sessions as s (s.id)}
          <label class="tick"><input type="checkbox" name="pick" value="{s.id}|{s.at ?? ''}" /> <span>{s.man}, {s.at ? WHEN.format(new Date(s.at)) : `${s.day} ${s.time}`} · {s.mode}{s.confirmed ? '' : ' (you have not answered)'}</span></label>
        {/each}</fieldset>
      <label>Name a colleague (if you want to)<select name="colleague"><option value="">Nobody</option>{#each data.names as n (n)}<option>{n}</option>{/each}</select></label>
      <p>Ask your colleague first. Each man chooses for himself: nothing is booked, and your colleague is told nothing about him.</p>
      <button>Tell these men</button>
    </form>
  {/if}
  <h2>Other work</h2>
  <p>A ticket you don't renew goes back to the queue by itself. A question a man asked you stays with you: he asked you, and nobody else can open it.</p>
  <a class="back" href="/expert/questions">Questions men asked you</a>
  <a class="back" href="/expert/bookings">Your sessions</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick span { min-width: 0; overflow-wrap: anywhere; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
