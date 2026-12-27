<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import mod from '../../../../config/moderation.v0.json';
  import rule from '../../../../config/spam-burst.v0.json';
  let { data, form } = $props();
  const kept = $derived((form && 'kept' in form ? form.kept : {}) as Record<string, string>);
  const at = (t: string) => WHEN.format(new Date(t)), n = (c: number, one: string, many: string) => (c === 1 ? `1 ${one}` : `${c} ${many}`);
</script>

{#snippet his(p: { handle: string; room: string; at: string; reply: boolean; words: string })}
  <p class="who">{p.handle}, {p.reply ? 'a reply in' : 'in'} {p.room}. {at(p.at)}</p><p class="words">{p.words}</p>
{/snippet}

<!-- MD-27 Spam burst (F207). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Posts that say almost the same</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-27">
  <h1>Posts that say almost the same</h1>
  <p>MCSA counts them. It holds nothing and removes nothing by itself: you do. It looks back {rule.lookBackHours} hours, and never in a private Fireside, a crew or a sensitive room.</p>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'done' in form && form.done}<p class="box" role="status">{form.done}</p>{/if}
  {#if data.down}<p class="box" role="alert">These posts could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Up now</h2>
    {#if !data.found.length}<p>There is no burst right now.</p>{/if}
    {#each data.found as b, i (b.key)}
      <section aria-labelledby="f-{b.key}" data-burst="found">
        <h3 id="f-{b.key}">Burst {i + 1}: {n(b.posts.length, 'post', 'posts')} by {n(b.men, 'man', 'men')}</h3>
        <p>In {b.rooms.join(', ')}.{#if b.own} One of them is yours: a different moderator decides that one.{/if}{#if b.care} The review queue has {n(b.care, 'post', 'posts')} of these: a person looks after {b.care === 1 ? 'that man' : 'those men'} first, so "Hold all" leaves {b.care === 1 ? 'it' : 'them'} up.{/if}</p>
        <p class="words">{b.words}</p>
        <form method="POST" action="?/hold&why={encodeURIComponent(data.why)}"><input type="hidden" name="id" value={b.key} /><button aria-label="Hold all: burst {i + 1}">Hold all</button></form>
        <p>Holding hides them until you decide. The men who wrote them still see them, and are told.</p>
        <details><summary>Read each post in burst {i + 1}</summary><ul>{#each b.posts as p (p.id)}<li>{@render his(p)}</li>{/each}</ul></details>
      </section>
    {/each}
    <h2>Held, waiting for a person</h2>
    {#if !data.held.length}<p>No burst is held.</p>{/if}
    {#each data.held as b, i (b.id)}
      <section aria-labelledby="h-{b.id}" data-burst="held">
        <h3 id="h-{b.id}">Held {i + 1}: {n(b.posts.length, 'post', 'posts')}</h3>
        <p>Held since {at(b.at)}.{#if b.late} <strong>That is more than {rule.flagAfterHours} hours: please decide.</strong>{/if}{#if b.own} One of them is yours: a different moderator decides that one.{/if}</p>
        <ul>
          {#each b.posts as p, k (p.id)}
            <li>{@render his(p)}
              <form method="POST" action="?/release&why={encodeURIComponent(data.why)}"><input type="hidden" name="holdId" value={p.holdId} /><input type="hidden" name="seen" value={p.seen} /><button class="ghost" aria-label="Let it through: post {k + 1} of held {i + 1}">Let it through</button></form>
              {#if p.care}<p><strong>This is with the review queue.</strong> The man may not be okay, so it can't be removed with a rule. If it could hurt other men, cover it.</p><form method="POST" action="?/cover&why={encodeURIComponent(data.why)}"><input type="hidden" name="holdId" value={p.holdId} /><button class="ghost" aria-label="Cover it for now: post {k + 1} of held {i + 1}">Cover it for now</button></form>{/if}
            </li>
          {/each}
        </ul>
        {@const rest = b.posts.filter((p) => !p.care)}
        {#if rest.length}
          <details open={kept.burst === b.id}>
            <summary>Remove all of held {i + 1}</summary>
            <form method="POST" action="?/remove&why={encodeURIComponent(data.why)}">
              <input type="hidden" name="burst" value={b.id} />
              {#each rest as p (p.id)}<input type="hidden" name="holdId" value={p.holdId} /><input type="hidden" name="seen" value={p.seen} />{/each}
              <label>The rule they broke <select name="rule" value={kept.burst === b.id ? kept.rule : ''}><option value="">Pick a rule</option>{#each mod.rules as r (r.id)}<option value={r.id}>{r.label}</option>{/each}</select></label>
              <label>A line to each man (he reads this) <textarea name="toHim" rows="2" maxlength="300" value={kept.burst === b.id ? kept.toHim : ''}></textarea></label>
              <label class="tick"><input type="checkbox" name="sure" value="yes" /> I have read them. Remove {n(rest.length, 'post', 'posts')}.</label>
              <button aria-label="Remove all: held {i + 1}">Remove all</button>
            </form>
          </details>
        {/if}
      </section>
    {/each}
  {/if}
  <p><a href={data.back}>Back to reports</a></p>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  h2, h3, p { overflow-wrap: anywhere; }
  section { border-top: 1px solid currentColor; padding: 8px 0 16px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 8px 0; }
  .who { font-weight: 700; }
  label { display: block; margin-top: 12px; }
  .tick { display: flex; gap: 12px; align-items: center; min-height: 48px; }
  .tick input { width: 24px; height: 24px; flex: none; }
  select, textarea { display: block; width: 100%; box-sizing: border-box; min-height: 48px; font: inherit; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 700; }
</style>
