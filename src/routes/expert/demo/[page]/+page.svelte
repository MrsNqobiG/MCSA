<!-- G62: draws one professional demo from config/expert-demo.v0.json. Nothing typed or picked leaves the page. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Choices from '$lib/components/Choices.svelte';
  let { data } = $props();
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let words = $state<Record<string, string>>({});
  let picked = $state<Record<string, string[]>>({});
  let done = $state(false);
  const p = $derived(data.page);
  const full = $derived(p.blocks.every((b) => (!b.field || (words[b.h] ?? '').trim() !== '') && (!b.choices || (picked[b.h] ?? []).length > 0)));
  onMount(() => { ready = true; });
</script>

<svelte:head><title>{p.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code={p.code}>
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>{p.title}</h1>
    <p class="lede">{p.lede}</p>
    {#each p.blocks as b, i (b.h)}
      <section class="panel" aria-labelledby="b{i}">
        <h2 id="b{i}">{b.h}</h2>
        {#if b.quote}<blockquote>{b.quote}</blockquote>{/if}
        {#if b.rows}<dl>{#each b.rows as [k, v] (k)}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}</dl>{/if}
        {#each b.text ?? [] as t (t)}<p>{t}</p>{/each}
        {#if b.list}<ul>{#each b.list as t (t)}<li>{t}</li>{/each}</ul>{/if}
        {#if b.choices}<Choices legend="Pick one" name="c{i}" options={b.choices} bind:picked={() => picked[b.h] ?? [], (v) => { picked[b.h] = v; done = false; }} />{/if}
        {#if b.field}<label>{b.field}{#if b.long}<textarea rows="4" maxlength="2000" autocomplete="off" bind:value={() => words[b.h] ?? '', (v) => { words[b.h] = v; done = false; }}></textarea>{:else}<input type="text" maxlength="160" autocomplete="off" bind:value={() => words[b.h] ?? '', (v) => { words[b.h] = v; done = false; }} />{/if}</label>{/if}
      </section>
    {/each}
    {#if p.act}
      <button type="button" class="lk-btn wide" disabled={!ready || !full} onclick={() => (done = true)}>{p.act}</button>
      <p role="status">{done ? p.after : ''}</p>
    {/if}
    {#each p.notes ?? [] as n (n)}<p class="small">{n}</p>{/each}
    {#if p.link}<p><a class="back" href="/expert/demo/{p.link[0]}" data-sveltekit-reload>{p.link[1]}</a></p>{/if}
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h2, .panel p, ul, dl, dd, blockquote { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  blockquote { font: 500 calc(22px * var(--lk-a)) / 1.3 var(--lk-display); }
  ul { padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  dl div { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; }
  dl div + div { border-top: 1px solid var(--lk-hair); }
  dd { text-align: right; font-weight: 700; }
  textarea { width: 100%; }
  .lk-btn:disabled { opacity: 0.5; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
