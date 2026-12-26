<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
</script>

<!-- CP-04 A partner's lesson, typed in by an admin (F251). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>A partner's lesson</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="CP-04">
  <h1>A partner's lesson</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  <p>Community partners can't sign in yet, so you type in what they gave you. A professional looks at it, and then you publish it.</p>
  <p>Men see the partner's name with “Not a health professional”.</p>
  <form method="POST" class="fields">
    <label>The partner's name<input name="partner" required maxlength={data.most.partner} value={form?.partner ?? ''} /></label>
    <label>Name of the lesson<input name="title" required maxlength={data.most.title} value={form?.title ?? ''} /></label>
    <button>Start the lesson</button>
  </form>
  <a class="back" href="/admin/lessons">Lessons to publish</a>
</main>

<style>input { width: 100%; box-sizing: border-box; }</style>
