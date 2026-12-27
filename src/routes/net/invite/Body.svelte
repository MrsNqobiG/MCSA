<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- HP-16 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Invite to my Net</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="HP-16">
  <h1>Invite someone to your Net</h1>
  <p>He sees your name in MCSA and what you ask, and nothing else. If he says yes, he gets a line when you call your Net, and you two can write to each other without asking first, once your messages are open.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !data.signedIn}<a class="back" href="/signin">Sign in first</a>
  {:else if data.open}
    <form method="POST" class="fields">
      <label for="handle">His name in MCSA</label>
      <input id="handle" name="handle" required maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" value={form?.handle ?? data.handle} />
      <button>Send invite</button>
    </form>
  {:else}<p class="box">Your Net is not open yet.</p>{/if}
  <a class="back" href="/net">Back to my Net</a>
</main>
