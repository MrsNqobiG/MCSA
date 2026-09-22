<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // Moderator surface: plain copy, no kasi voice. This is the ENFORCEMENT queue only — reports
  // men filed. Distress disclosures are on /review and cannot appear here.
  let { data, form } = $props();
  const what = (k: string) => (k === 'post' ? 'a post' : k === 'member' ? 'a member profile' : 'a private message thread');
</script>

<svelte:head><title>Reports queue</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Reports queue</h1>
  <p class="demo">Prototype. Reports men filed with the Report button. A room moderator reads reports, not the room. Distress is handled elsewhere, by a different queue this page cannot see.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.decided}<p class="ok" role="status">Recorded: {form.decided}.</p>{/if}

  {#if data.needsWhy}
    <form method="GET" class="why">
      <label for="why">Why are you opening this queue? (logged)</label>
      <input id="why" name="why" required maxlength="200" />
      <button>Open queue</button>
    </form>
  {:else}
    {#if data.items.length === 0}<p class="empty">Nothing waiting.</p>{/if}
    {#each data.items as item (item.id)}
      <article class="item">
        <h2>Report about {what(item.kind)}{item.isDemo ? ' (demo content)' : ''}</h2>
        <p class="meta">Filed {new Date(item.createdAt).toLocaleString()}{item.roomId ? ` · room ${item.roomId}` : ''}</p>
        {#if item.target}
          <p class="body">{item.target.body}</p>
          <p class="meta">Posted by {item.target.handle}</p>
        {:else if item.kind === 'post'}
          <p class="body muted">(post no longer available)</p>
        {:else}
          <p class="body muted">Target: {item.ref}</p>
        {/if}
        {#if item.reason}<p class="reason">Reporter wrote: {item.reason}</p>{/if}
        <form method="POST" action="?/decide" class="decide">
          <input type="hidden" name="id" value={item.id} />
          <label for="note-{item.id}">Your note (logged with your decision)</label>
          <input id="note-{item.id}" name="note" required maxlength="300" />
          <div class="row">
            <button name="decision" value="kept" class="ghost">Keep</button>
            <button name="decision" value="removed">Remove{item.kind === 'post' ? ' post' : ''}</button>
          </div>
        </form>
      </article>
    {/each}
  {/if}
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  h2 { font-size: 16px; margin: 0; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .why, .decide { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  label { font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; min-width: 0; width: 100%; box-sizing: border-box; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  button.ghost { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .empty, .muted { color: var(--muted); }
  .item { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .meta, .reason { margin: 0; font-size: 12.5px; color: var(--muted); overflow-wrap: anywhere; }
  .body { margin: 0; font-size: 16px; overflow-wrap: anywhere; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; margin: 0; }
  .ok { color: var(--muted); margin: 0; }
</style>
