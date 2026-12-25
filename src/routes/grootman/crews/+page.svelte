<!-- GM-15 Crews I guide (F201). ⟦COPY-UNREVIEWED⟧ He is in these crews like any man. As the backup he opens the huddle when the man whose turn it is can't. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state('');
  const send = (id: string) => () => { busy = id; return async ({ update }: { update: () => Promise<void> }) => { await update(); busy = ''; }; };
  type Crew = (typeof data.crews)[number];
  const opens = (c: Crew) => !c.next?.opener ? 'Nobody is set to open it yet.' : c.next.opener.me ? 'You open it.' : `${c.next.opener.handle ?? 'One of the men'} opens it.`;
</script>

<svelte:head><title>Crews I guide · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="guide" data-screen-code="GM-15">
  <h1>Crews I guide</h1>
  {#if form?.message}<p role="alert"><strong>{form.message}</strong></p>{/if}
  {#if form?.done}<p role="status"><strong>{form.done}</strong></p>{/if}
  {#if !data.his}<p role="status">This page is for grootmen. When you walk with a man, your crews show here.</p>
  {:else if !data.crews.length}<p role="status">You are not in a crew yet. You can guide only a crew you are in yourself.</p><a class="lk-btn wide" href="/crews">Find a crew</a>
  {:else}
    <p>The men take turns to open the huddle. The backup opens it when the man whose turn it is can't. You see what every man in the crew sees, and nothing more.</p>
    {#if !data.stands}<p>You can offer to be a backup while you walk with a man and are not on a break. Until then the next man opens.</p>{/if}
    <ul>
      {#each data.crews as c (c.id)}
        <li data-crew={c.id}>
          <h2>{c.name}</h2>
          <p>{c.theme} · {c.language} · {c.time}</p>
          {#if c.sensitive}<p>What this crew is about is private. Don't name it outside the crew.</p>{/if}
          {#if c.next}<p>{c.next.state === 'live' ? 'The huddle is on now.' : c.next.state === 'ended' ? 'This week\'s huddle is over.' : `Next huddle: ${WHEN.format(new Date(c.next.startsAt))}. ${opens(c)}`}</p>{/if}
          <p><strong>{c.backup === 'me' ? 'You are the backup.' : c.backup === 'other' ? 'Another grootman is the backup.' : 'This crew has no backup.'}</strong></p>
          <a class="lk-btn wide" class:ghost={c.next?.state !== 'live'} href="/crews/{c.id}/huddle" aria-label="Open the huddle of {c.name}">Open the huddle</a>
          {#if c.backup === 'me' || (c.backup === 'none' && data.stands)}
            <form method="POST" use:enhance={send(c.id)}><input type="hidden" name="crew" value={c.id} /><input type="hidden" name="on" value={c.backup === 'me' ? 'no' : 'yes'} />
              <button class="lk-btn ghost wide" disabled={busy === c.id} aria-label="{c.backup === 'me' ? 'Stop being the backup' : 'Be the backup'}: {c.name}">{busy === c.id ? 'One moment…' : c.backup === 'me' ? 'Stop being the backup' : 'Be the backup'}</button></form>
          {/if}
        </li>
      {/each}
    </ul>
    <p>You are not a counsellor. If a man in the crew is not safe, <a href="/help" data-sveltekit-reload>open the help options</a> with him.</p>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .guide { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-direction: column; gap: 10px; padding: 18px 0; border-top: 1px solid var(--t-line); }
  main h2 { margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-text); font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); overflow-wrap: anywhere; }
</style>
