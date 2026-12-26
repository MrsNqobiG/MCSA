<!-- G62, G65: draws one demo screen (config/*-demo.v0.json), or the list of them. Nothing typed or picked leaves the page. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Choices from '$lib/components/Choices.svelte';
  import type { openDemo } from '$lib/server/demo-pages';
  let { data }: { data: ReturnType<typeof openDemo> } = $props();
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let words = $state<Record<string, string>>({});
  let picked = $state<Record<string, string[]>>({});
  let done = $state(false);
  const p = $derived(data.page);
  const got = (key: string) => picked[key] ?? [];
  const set = (key: string, v: string[]) => { picked[key] = v; done = false; };
  // what still has to be filled in, by its heading; a part marked optional is his choice
  const missing = $derived((p?.blocks ?? []).filter((b) => !b.optional && ((b.field && !(words[b.h] ?? '').trim()) || (b.choices && !got(b.h).length) || (b.ticks && got(b.h + '+').length < b.ticks.length))).map((b) => b.h));
  onMount(() => { ready = true; });
</script>

<svelte:head><title>{p?.title ?? data.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code={p?.code}>
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>{p?.title ?? data.title}</h1>
    <p class="lede">{p?.lede ?? data.lede}</p>
    {#if p}
      {#each p.blocks as b, i (b.h)}
        <section class="panel" aria-labelledby="b{i}">
          <h2 id="b{i}">{b.h}</h2>
          {#if b.quote}<blockquote>{b.quote}</blockquote>{/if}
          {#if b.rows}<dl>{#each b.rows as [k, v] (k)}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}</dl>{/if}
          {#each b.text ?? [] as t (t)}<p>{t}</p>{/each}
          {#if b.list}<ul class:keys={b.list.every((t) => /^\d /.test(t))}>{#each b.list as t (t)}<li>{t}</li>{/each}</ul>{/if}
          {#if b.choices}<Choices legend="Pick one" name="c{i}" options={b.choices} bind:picked={() => got(b.h), (v) => set(b.h, v)} />{/if}
          {#if b.many}<Choices legend="Pick any, or none" name="m{i}" options={b.many} many bind:picked={() => got(b.h + '*'), (v) => set(b.h + '*', v)} />{/if}
          {#if b.ticks}<Choices legend="Tick each one" name="t{i}" options={b.ticks} many bind:picked={() => got(b.h + '+'), (v) => set(b.h + '+', v)} />{/if}
          {#if b.field}<label>{b.field}{#if b.long}<textarea rows="4" maxlength="2000" autocomplete="off" bind:value={() => words[b.h] ?? '', (v) => { words[b.h] = v; done = false; }}></textarea>{:else}<input type="text" maxlength="160" autocomplete="off" bind:value={() => words[b.h] ?? '', (v) => { words[b.h] = v; done = false; }} />{/if}</label>{/if}
        </section>
      {/each}
      {#if p.act}
        <button type="button" class="lk-btn wide" class:off={missing.length > 0} disabled={!ready || missing.length > 0} aria-describedby="still" onclick={() => (done = true)}>{p.act}</button>
        <p id="still" class="small">{missing.length ? `Still to fill in: ${missing.join(', ')}` : ''}</p>
        <p role="status">{done ? p.after : ''}</p>
      {/if}
      {#each p.notes ?? [] as n (n)}<p class="small">{n}</p>{/each}
      {#if p.link}<p><a class="back" href="{data.base}/{p.link[0]}" data-sveltekit-reload>{p.link[1]}</a></p>{/if}
      <p><a class="back" href={data.base} data-sveltekit-reload>All the demo pages</a></p>
    {:else}
      {#each data.groups ?? [] as [name, links], i (name)}
        <section class="panel" aria-labelledby="g{i}">
          <h2 id="g{i}">{name}</h2>
          <ul class="links">{#each links as [slug, title] (slug)}<li><a class="back" href="{data.base}/{slug}" data-sveltekit-reload>{title}</a></li>{/each}</ul>
        </section>
      {/each}
    {/if}
    <p><a class="back" href={data.home[0]} data-sveltekit-reload>{data.home[1]}</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h2, .panel p, ul, dl, dd, blockquote { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  blockquote { font: 500 calc(22px * var(--lk-a)) / 1.3 var(--lk-display); }
  ul { padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  .links, .keys { list-style: none; padding: 0; }
  .links { gap: 0; }
  dl div { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; }
  dl div + div { border-top: 1px solid var(--lk-hair); }
  dt { overflow-wrap: break-word; } /* G103: beside a long answer, "You" broke into "Yo" and "u" */
  dd { text-align: right; font-weight: 700; }
  textarea { width: 100%; }
  .off { opacity: 0.5; } /* G78: only while something is not filled in; a button that waits for the page is never faded */
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
