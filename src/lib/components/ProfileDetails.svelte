<!-- N14 (F23, 22 Dec 2026): the province and languages other men see on his profile. Fixed lists, empty until he picks. Nothing is
     saved until he taps Save, and the page says so; if it can't be saved, his picks stay where they are.
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { read, send, type Failed } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import { Picker, SubmitButton } from '$lib/look/kit/index.js';

  type Got = { state: 'ok'; provinces: string[]; languages: string[] };
  let got = $state<Got | Failed | null>(null);
  let province = $state(''), languages = $state<string[]>([]), saved = $state(''), busy = $state(false), said = $state(''), failed = $state('');
  const now = $derived(JSON.stringify([province, [...languages].sort()]));
  const changed = $derived(now !== saved);

  async function load() {
    got = null;
    const r = await read(fetch, '/api/profile/details');
    if (r.state !== 'ok') { got = r; return; }
    const c = r.body.choices as { provinces: string[]; languages: string[] } | undefined;
    if (!c || !Array.isArray(r.body.languages)) { got = { state: 'error' }; return; }
    province = (r.body.province as string | null) ?? ''; languages = r.body.languages as string[];
    saved = now; got = { state: 'ok', ...c };
  }
  onMount(() => { void load(); });
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!changed) { said = 'Nothing has changed.'; return; }
    busy = true; said = ''; failed = '';
    const sent = now, none = !province && !languages.length, r = await send(fetch, 'POST', '/api/profile/details', { province: province || null, languages });
    if (r.ok) { saved = sent; said = none ? 'Saved. Neither one shows on your profile.' : 'Saved. Other men see this now.'; } else failed = whyNot('Not saved. Your picks are still here.', r.reason);
    busy = false;
  }
</script>

{#if got?.state === 'ok'}
  <form class="panel" onsubmit={save} data-part="details">
    <Picker name="province" label="Province" placeholder="Not shown" items={got.provinces.map((p) => ({ value: p, label: p }))} bind:value={province}/>
    <fieldset>
      <legend>Languages you speak</legend>
      {#each got.languages as l (l)}<label class="tick"><input type="checkbox" name="languages" value={l} bind:group={languages}/> {l}</label>{/each}
    </fieldset>
    <p class="small">Leave these empty and nobody sees them. The more you show, the easier it is to guess who you are.</p>
    <SubmitButton label="Save" waiting="Saving…" state={busy ? 'waiting' : 'idle'}/>
    <p class="small" role="status">{changed ? failed || 'Not saved yet.' : said}</p>
  </form>
{:else if got?.state === 'error'}
  <div class="panel"><p role="status">Your province and languages didn't load.</p><button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button></div>
{:else if !got}<p class="panel" role="status">Loading…</p>{/if}

<style>
  .panel { margin: 0; padding: 12px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  legend { padding: 0; font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .tick { min-height: 48px; display: flex; align-items: center; gap: 12px; font-size: calc(15.5px * var(--lk-a)); }
  .tick input { width: 24px; height: 24px; margin: 0; flex: none; accent-color: var(--t-accent); }
  .small { margin: 0; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; min-height: 1.45em; }
</style>
