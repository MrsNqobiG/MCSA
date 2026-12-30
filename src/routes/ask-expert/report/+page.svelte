<!-- F218 Report a professional: from his booking, or from an answer he got. ⟦COPY-UNREVIEWED⟧ Plain voice (an expert surface).
     A plain form, nothing kept on the phone. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const sent = $derived(!!(form && 'sent' in form)), kept = $derived(form && 'rule' in form ? form : null);
</script>

<svelte:head><title>Report a professional · Men's Conference SA</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
  <main data-screen-code="N9" data-state={sent ? 'sent' : data.who ? 'form' : 'none'}>
    <h1>Report {data.who ?? 'a professional'}</h1>
    {#if kept?.message}<p class="box" role="alert">{kept.message}</p>{/if}
    {#if sent}
      <p class="box" role="status">Sent. A moderator reads it.</p>
      <p>We never tell the professional who reported them. Your bookings stay as they are. You can cancel one yourself, and you can block them.</p>
      {#if data.who}<a class="lk-btn wide" href="/safety/block?handle={encodeURIComponent(data.who)}">Block {data.who}</a>{/if}
    {:else if !data.signedIn}
      <p>Sign in to report a professional.</p>
      <a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if data.down}<p class="box" role="alert">This page could not be loaded. Nothing was sent. Open it again in a moment.</p>
    {:else if !data.who}<p class="box" role="status">That professional is not on MCSA any more.</p>
    {:else}
      <p>A moderator reads this. We never tell the professional who reported them. If they are asked for their side, a moderator writes the question and leaves you out of it.</p>
      <p><b>If you are not safe right now, don't wait for this.</b></p>
      <a class="quiet" href="/help" data-sveltekit-reload>Open the help numbers</a>
      <form method="POST">
        <fieldset>
          <legend>What was wrong?</legend>
          {#each data.rules as c (c.id)}<label class="tick"><input type="radio" name="rule" value={c.id} required checked={kept?.rule === c.id} /> {c.label}</label>{/each}
        </fieldset>
        <label class="note" for="r-note">What happened (optional)</label>
        <textarea id="r-note" name="note" rows="4" maxlength={data.most} value={kept?.note ?? ''}></textarea>
        <button type="submit" class="lk-btn wide">Send report</button>
      </form>
    {/if}
    <a class="quiet" href="/bookings">My bookings</a>
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  form { display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend, .note { font-weight: 700; padding: 0; }
  .tick { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-text); }
  textarea { width: 100%; box-sizing: border-box; padding: 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
