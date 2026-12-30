<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import mod from '../../../../../config/moderation.v0.json';
  let { data, form } = $props();
  const kept = $derived((form && 'kept' in form ? form.kept : {}) as Record<string, string>);
  const span = (h: number) => (h < 48 ? `${h} hours` : `${h / 24} days`);
  const TOLD = { removal: 'Removed', timeout: 'Paused', warning: 'Warned' };
  const r = $derived(data.report), when = (at: string) => WHEN.format(new Date(at));
  const what = { post: 'a post', member: 'a member profile', shoutout: 'a shoutout', dm: 'a private message thread' };
</script>

<!-- MD-08 Report detail and MD-15 Edit history, reading only (F169). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>One report</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-08">
  <h1>{r ? `Report about ${what[r.kind]}` : 'One report'}</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'asked' in form && form.asked}<p class="box" role="status">{form.asked}</p>{/if}
  {#if form && 'done' in form && form.done}<p class="box" role="status">{form.done}</p>
  {:else if data.down}
    <p class="box" role="alert">This report could not be loaded. Open this page again in a moment.</p>
  {:else if data.taken}
    <p class="box" data-taken>Another moderator is reading this report. It comes back at the latest {when(data.taken)}.</p>
  {:else if !r}
    <p>This report is not open any more. Someone may have decided it already.</p>
  {:else}
    {#if data.until}<form method="POST" action="?why={encodeURIComponent(data.why)}&/giveBack" class="fields"><p>You have this report until {when(data.until)}. Until then nobody else can decide it.</p><button class="ghost">Give it back</button></form>{/if}
    {#if r.isDemo}<p class="box">Demo content. No real man wrote it.</p>{/if}
    <p>Sent in {when(r.filedAt)}.{r.others ? ` ${r.others} more open ${r.others === 1 ? 'report' : 'reports'} about the same thing.` : ''}</p>
    <p>{r.reason ? `The reporter wrote: ${r.reason}` : 'The reporter gave no reason.'}</p>

    {#if r.gone}<p>The author deleted this post. You can still close the report.</p>
    {:else if r.post}
      <h2>What was reported</h2>
      <section class="box" aria-label="What was reported" data-reported>
        <p class="words">{r.post.body}</p>
        <p class="by">{r.post.handle}, <time datetime={r.post.at}>{when(r.post.at)}</time>{r.post.editedAt ? '. Edited' : ''}{r.post.hidden ? '. Already taken down' : ''}</p>
      </section>
      {#if r.post.before.length}
        <details><summary>Earlier versions ({r.post.before.length})</summary>
          {#each r.post.before as b, i (i)}<div class="line"><p class="words">{b.body}</p><p class="by">Until he changed it, <time datetime={b.at}>{when(b.at)}</time></p></div>{/each}</details>
      {/if}

      <h2>The thread it is in</h2>
      {#if r.answers === 'trusted'}<p>It answers a post its author shared only with men he trusts, so that one is not shown here.</p>
      {:else if r.answers}<div class="line"><p class="words">{r.answers.body}</p><p class="by">{r.answers.handle}, <time datetime={r.answers.at}>{when(r.answers.at)}</time>. The post it answers</p></div>{/if}
      {#each r.replies as t, i (i)}<div class="line" data-reported={t.reported ? 'yes' : undefined}><p class="words">{t.reported ? 'The reported reply' : t.body}</p><p class="by">{t.handle}, <time datetime={t.at}>{when(t.at)}</time></p></div>
      {:else}{#if !r.answers}<p>Nobody has replied.</p>{/if}{/each}
      {#if r.more}<p>A long thread: these are the replies nearest to it.</p>{/if}

      {#if r.room}<h2>{r.room.name}: its rules</h2>
        {#if r.room.rules.length}<ul>{#each r.room.rules as rule, i (i)}<li>{rule}</li>{/each}</ul>{:else}<p>This Fireside has no rules of its own. The house rules hold.</p>{/if}{/if}
    {:else if r.kind === 'dm'}<p>You can't see private messages. Decide on what the reporter wrote.</p>{/if}

    <h2>Decided before</h2>
    {#each r.earlier as e, i (i)}<div class="line"><p><b>{e.decision === 'removed' ? 'Removed' : 'Kept'}</b> by {e.by ?? 'a moderator whose account is gone'}, <time datetime={e.at}>{when(e.at)}</time></p><p class="words">{e.note || 'No note.'}</p></div>
    {:else}<p>Nobody has decided about this before.</p>{/each}

    {#if r.told}
      <h2>What he was told before</h2>
      {#each r.told as t, i (i)}<div class="line"><p><b>{TOLD[t.kind]}</b>{t.room ? ` in ${t.room}` : ''}, <time datetime={t.at}>{when(t.at)}</time>{t.undone ? '. Taken back after a second look' : ''}</p><p>{t.reason}</p></div>
      {:else}<p>Nothing. No post of his was removed, and he was not warned or paused.</p>{/each}
    {/if}

    {#if r.pro}
      <h2>His side</h2>
      <p>His verified mark stays up while this is open, and men can still book him. If a man could be in danger, ask an admin now: an admin can take his role away the same minute, and the mark goes with it.</p>
      {#if data.side}
        <div class="line"><p>He was asked on <time datetime={data.side.askedAt}>{when(data.side.askedAt)}</time>:</p><p class="words">{data.side.what}</p></div>
        {#if data.side.answer}<div class="line"><p>He answered on <time datetime={data.side.answeredAt}>{when(data.side.answeredAt ?? data.side.askedAt)}</time>:</p><p class="words">{data.side.answer}</p></div>
        {:else}<p>He has not answered yet. You can still decide.</p>{/if}
      {:else}
        <p>He is a professional here. You can hear his side before you decide. He reads only what you write now, never the reporter's words or name. He sees few men, so leave out a date, a place or anything else that shows who it was.</p>
        <form method="POST" action="?why={encodeURIComponent(data.why)}&/side" class="fields">
          <label>What he should answer<textarea name="what" rows="4" required maxlength={data.whatMost}>{kept.what ?? ''}</textarea></label>
          <button class="ghost">Ask for his side</button>
        </form>
      {/if}
    {/if}

    {#if r.mine}<p class="box">This is about you, so a different moderator decides.</p>
    {:else if r.care}
      <!-- L978 -->
      <h2>With the review queue</h2>
      <p>The man may not be okay, and a person looks after him first. So he can't be warned, paused or banned for this, and it can't be removed with a rule.</p>
      <p>If it could hurt other men, cover it: only he sees it then, with the help numbers. Nothing is held against him, and this report is closed.</p>
      <form method="POST" action="?why={encodeURIComponent(data.why)}&/cover" class="fields"><button>Cover it for now</button></form>
    {:else if r.care === null}<p class="box">MCSA can't see right now if this post is with the review queue, so a warning, a pause and a ban are not offered. Open this page again in a moment.</p>
    {:else if r.canWarn}
      <h2>Keep it up, but say something</h2>
      <p>His {r.canWarn.what} stays. He reads the rule's words, then your line. He can ask for a second look, and Help stays open to him. He never sees who decided, or your note.</p>
      <form method="POST" action="?why={encodeURIComponent(data.why)}&/step" class="fields">
        <label>What happens<select name="step" required><option value="">Pick one</option><option value="warn" selected={kept.step === 'warn'}>Warn him</option>{#if r.canWarn.room}{#each mod.timeoutHours as h (h)}<option value={h} selected={kept.step === String(h)}>Pause his posting in {r.canWarn.room} for {span(h)}</option>{/each}{/if}</select></label>
        <label>The rule (he reads these words)<select name="rule" required><option value="">Pick one</option>{#each mod.rules as x (x.id)}<option value={x.id} selected={!('ban' in kept) && kept.rule === x.id}>{x.id === 'other' ? x.label : x.words}</option>{/each}</select></label>
        <label>A line to him (optional)<input name="toHim" maxlength="300" value={'ban' in kept ? '' : (kept.toHim ?? '')} /></label>
        <label>Your note (other moderators read it, he does not){r.times >= mod.noteWhenReported ? `. Reported ${r.times} times, so to keep it up, write why` : ', if you want to add one'}<input name="note" required={r.times >= mod.noteWhenReported} maxlength="300" value={'ban' in kept ? '' : (kept.note ?? '')} /></label>
        <button>Tell him, and close this report</button>
      </form>
    {/if}
    {#if r.canBan === 'yes'}
      <details open={'ban' in kept}><summary>Ask for a ban</summary>
        <p>One admin decides. Until then nothing changes for him. A ban closes everything other men write to him, and he can't write to them. Help, his care and his own data stay open. It has no end date until an admin ends it. He can ask for a second look.</p>
        <form method="POST" action="?why={encodeURIComponent(data.why)}&/ban" class="fields">
          <label>The rule he broke (he reads these words)<select name="rule" required><option value="">Pick one</option>{#each mod.rules as x (x.id)}<option value={x.id} selected={'ban' in kept && kept.rule === x.id}>{x.id === 'other' ? x.label : x.words}</option>{/each}</select></label>
          <label>A line he reads if the admin agrees (optional)<input name="toHim" maxlength="300" value={'ban' in kept ? kept.toHim : ''} /></label>
          <label>Why a pause is not enough (the admins read it, he does not)<input name="note" required maxlength="300" value={'ban' in kept ? kept.note : ''} /></label>
          <button class="ghost">Ask an admin</button>
        </form></details>
    {:else if r.canBan === 'asked'}<p>A ban was asked for. An admin decides it.</p>
    {:else if r.canBan === 'banned'}<p>He is banned already.</p>
    {:else if r.canBan === 'staff'}<p>He works here, so he can't be banned. An admin takes his role away first.</p>{/if}
  {/if}
  {#if r}<a class="back" href="/moderate/outside?from={r.id}">Outside help: when the law may need a report</a>{/if}
  <a class="back" href="/moderate/bans">Bans</a>
  <a class="back" href={r ? `${data.back}#report-${r.id}` : data.back}>{r ? (r.care ? 'Keep it as it is, on the reports page' : 'Keep or remove it, on the reports page') : 'Back to the reports'}</a>
</main>

<style>
  textarea { padding: 10px 12px; }
  .line { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .by { font-size: 14px; color: var(--muted); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 600; }
</style>
