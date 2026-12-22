<!-- Batch 06 · MJ-10 (someone else's post) & MJ-11 (your own post) actions sheet (C18), reviewed 19 Dec 2026.
     F1 (22 Dec): used for a reply too; Edit shows only while it can still be edited.
     A menu only: every action is the caller's callback or a link, so whether it is real is decided by the page that
     mounts it (src/routes/posts/[id], another group). Review: "care team" wording removed — /worried is not connected to
     anyone yet and says so; the description no longer promises it. -->
<script lang="ts">
  import Icon from '$lib/look/Icon.svelte';
  import { Sheet } from '$lib/look/kit/index.js';

  let {
    open = $bindable(false),
    postId,
    authorHandle,
    isOwn = false,
    saved = false,
    isReply = false,
    canEdit = true,
    repliesLocked = false,
    repliesClosed = false,
    onToggleSave,
    onToggleReplies,
    countsShown = false,
    onToggleCounts,
    onOpenReport,
    onBlockAuthor,
    onCopyLink
  }: {
    open?: boolean;
    postId: string;
    authorHandle: string;
    isOwn?: boolean;
    saved?: boolean;
    isReply?: boolean;
    canEdit?: boolean;
    repliesLocked?: boolean;
    repliesClosed?: boolean;
    onToggleSave?: () => void;
    onToggleReplies?: () => void;
    countsShown?: boolean;
    onToggleCounts?: () => void;
    onOpenReport?: () => void;
    onBlockAuthor?: () => void;
    onCopyLink?: () => void;
  } = $props();

  const word = $derived(isReply ? 'reply' : 'post');
  const icon18 = { size: 18 };
  const sheetProps = $derived({
    title: isOwn ? `Your ${word}` : `${authorHandle}'s ${word}`,
    description: 'What would you like to do?'
  });

  function closeSheet() {
    open = false;
  }

  function handleToggleReplies() {
    onToggleReplies?.();
    open = false;
  }

  function handleToggleSave() {
    onToggleSave?.();
    open = false;
  }

  function handleOpenReport() {
    open = false;
    onOpenReport?.();
  }

  function handleBlockAuthor() {
    onBlockAuthor?.();
    open = false;
  }

  function handleCopyLink() {
    onCopyLink?.();
    open = false;
  }
</script>

<Sheet bind:open {...sheetProps}>
  <div class="sheet-acts" data-screen-code={isOwn ? 'MJ-11' : 'MJ-10'}>
    {#if isOwn}
      {#if canEdit}
        <a class="act" href="/posts/{postId}/edit" data-action="mj11.edit">
          <Icon name="pencil" {...icon18}/> <span>Edit {word}</span>
        </a>
      {/if}
      <a class="act" href="/posts/{postId}/delete" data-action="mj11.delete">
        <Icon name="trash-2" {...icon18}/> <span>Delete {word}</span>
      </a>
      {#if onToggleReplies && repliesClosed && repliesLocked}
        <p class="note">Replies stay closed on this post. Brothers can still show you Respect or Solidarity.</p>
      {:else if onToggleReplies}
        <button type="button" class="act" data-action="mj11.toggleReplies" onclick={handleToggleReplies}>
          <Icon name="message-square-text" {...icon18}/>
          <span>{repliesClosed ? 'Open replies again' : 'Turn replies off'}</span>
        </button>
      {/if}
      {#if onToggleCounts}
        <button type="button" class="act" data-action="mj11.toggleCounts" onclick={() => { onToggleCounts?.(); open = false; }}>
          <Icon name={countsShown ? 'eye-off' : 'eye'} {...icon18}/>
          <span>{countsShown ? 'Hide the reaction counts' : 'Show the reaction counts to everyone'}</span>
        </button>
      {/if}
    {:else}
      {#if onToggleSave}
        <button type="button" class="act" data-action="mj10.save" onclick={handleToggleSave}>
          <Icon name="bookmark" {...icon18}/>
          <span>{saved ? 'Remove from saved' : 'Save post'}</span>
        </button>
      {/if}

      <a class="act" href="/messages/ask?handle={encodeURIComponent(authorHandle)}" data-action="mj10.ask">
        <Icon name="message-square-text" {...icon18}/>
        <span>Ask if you can talk</span>
      </a>
      <a class="act" href="/worried" data-action="mj10.worried">
        <Icon name="heart-handshake" {...icon18}/>
        <span>I'm worried about him</span>
      </a>

      {#if onOpenReport}
        <button type="button" class="act" data-action="mj10.report" onclick={handleOpenReport}>
          <Icon name="flag" {...icon18}/>
          <span>Report a rule break</span>
        </button>
      {:else}
        <a class="act" href="/posts/report?post={encodeURIComponent(postId)}" data-action="mj10.report">
          <Icon name="flag" {...icon18}/>
          <span>Report a rule break</span>
        </a>
      {/if}

      {#if onBlockAuthor}
        <button type="button" class="act" data-action="mj10.block" onclick={handleBlockAuthor}>
          <Icon name="eye-off" {...icon18}/>
          <span>Block {authorHandle} (both ways)</span>
        </button>
      {/if}
    {/if}

    {#if onCopyLink}
      <button type="button" class="act" data-action="post.copyLink" onclick={handleCopyLink}>
        <Icon name="copy" {...icon18}/>
        <span>Copy link</span>
      </button>
    {/if}

    <button type="button" class="lk-btn ghost wide" onclick={closeSheet}>Close</button>
  </div>
</Sheet>

<style>
  .sheet-acts { display: flex; flex-direction: column; gap: 8px; }
  .act { min-height: 50px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(15px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-decoration: none; display: flex; align-items: center; gap: 10px; cursor: pointer; text-align: left; }
  .note { margin: 4px 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
