<!-- N14 (F23, 22 Dec 2026): the province and languages other men see on his profile. Fixed lists, empty until he picks. Nothing is
     saved until he taps Save, and the page says so; if it can't be saved, his picks stay where they are.
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import { read, send, type Failed } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import { Picker, SubmitButton } from '$lib/look/kit/index.js';
  import { keepBox, loadBox } from '$lib/box-drafts.js';
  import { hisPhone } from '$lib/his-phone.js';
  import { mergePicks, samePicks, type Picks } from '$lib/picks-merge';

  /** F517: `after`: what stands above it is there, so it can be shown and stay put. `there`: this one has its answer. */
  let { after = true, there = $bindable(false) }: { after?: boolean; there?: boolean } = $props();
  type Got = { state: 'ok'; provinces: string[]; languages: string[] };
  let got = $state<Got | Failed | null>(null);
  let province = $state(''), languages = $state<string[]>([]), saved = $state(''), busy = $state(false), said = $state(''), failed = $state('');
  $effect(() => { if (got) there = true; });
  const now = $derived(JSON.stringify([province, [...languages].sort()]));
  const changed = $derived(now !== saved);
  // F260 (X-11): what this phone started from goes with a save, so a change from his other phone is kept too; two provinces are his choice
  let was: Picks = { province: null, languages: [] }, other = $state<string | null | undefined>();
  const mine = (): Picks => ({ province: province || null, languages });
  const show = (p: Picks) => { province = p.province ?? ''; languages = p.languages; };
  const text = (p: Picks) => JSON.stringify([p.province ?? '', [...p.languages].sort()]);
  // F128, F142: picks MCSA gave no answer about stay on his phone (encrypted, gone at log-out). They go by themselves only while
  // this page is open, and only the ones he tapped Save on in this visit; after that nothing goes without his tap.
  const BOX = 'profile-picks';
  let waits = $state(false), his = false, asked = '';
  const keep = (picks: string | null) => keepBox(BOX, picks, his).catch(() => 'none' as const);
  $effect(() => { if (waits && !busy) void keep(changed ? JSON.stringify([...JSON.parse(now), was]) : null); }); // what he changes after that is what is kept

  async function load() {
    got = null;
    const r = await read(fetch, '/api/profile/details');
    if (r.state !== 'ok') { got = r; return; }
    const c = r.body.choices as { provinces: string[]; languages: string[] } | undefined;
    if (!c || !Array.isArray(r.body.languages)) { got = { state: 'error' }; return; }
    province = (r.body.province as string | null) ?? ''; languages = r.body.languages as string[];
    saved = now; was = mine(); got = { state: 'ok', ...c };
    his = await hisPhone(); // F141
    const kept = (await loadBox(BOX, his).catch(() => null))?.text;
    if (!kept || changed) return; // he is picking already: his new picks stand
    try {
      const [p, ls, from] = JSON.parse(kept) as [string, string[], Picks?];
      if (text({ province: p || null, languages: ls }) === saved || (p && !c.provinces.includes(p)) || !ls.every((l) => c.languages.includes(l))) { void keep(null); return; }
      if (from) was = from;
      province = p; languages = ls; waits = true;
      failed = 'Your unsaved picks were still on this phone. Not saved yet: tap Save.';
    } catch { void keep(null); }
  }
  onMount(() => {
    void load();
    const back = () => { if (waits && changed && !busy && now === asked) void save(); };
    addEventListener('online', back);
    return () => removeEventListener('online', back);
  });
  async function save(e?: SubmitEvent) {
    e?.preventDefault();
    if (busy) return;
    if (!changed) { said = 'Nothing has changed.'; return; }
    busy = true; said = ''; failed = '';
    const sent = mine(), from = was; asked = now;
    const r = await send(fetch, 'POST', '/api/profile/details', { ...sent, was: from });
    const stands = (r.ok ? r.body.now : r.now) as Picks | undefined;
    if (r.ok) {
      was = stands ?? sent; saved = text(was); waits = false; other = undefined; void keep(null);
      if (stands) show(mergePicks(sent, mine(), stands)); // a pick he changed while it was saving stays changed
      said = (samePicks(was, sent) ? 'Saved.' : 'Saved, together with the changes from your other phone.') + (was.province || was.languages.length ? ' Other men see this now.' : ' Neither one shows on your profile.');
    }
    else if (r.reason === 'changed_elsewhere' && stands) { // both phones picked a province: the rest is merged, and he chooses
      show({ ...mergePicks(from, sent, stands), province: sent.province }); was = stands; saved = text(stands); other = stands.province; waits = false; void keep(null);
      failed = `Not saved yet. On your other phone ${other ? `you picked ${other}` : 'you took your province off'}. Here ${province ? `you picked ${province}` : 'you took it off'}. Tap Save to use the one from here.`;
    }
    else if (r.reason === 'offline' && (await keep(JSON.stringify([...JSON.parse(asked), from]))) === 'kept') { waits = true; failed = "MCSA didn't answer, so we can't say if that went through. Your picks are kept on this phone. If you leave this page, they are not saved until you come back here and tap Save."; }
    else failed = whyNot('Not saved. Your picks are still here.', r.reason);
    busy = false;
  }
</script>

{#if !got || !after}<p class="panel" role="status">Loading…<Slow /></p>
{:else if got.state === 'ok'}
  <form class="panel" onsubmit={save} data-part="details">
    <Picker name="province" label="Province" placeholder="Not shown" items={got.provinces.map((p) => ({ value: p, label: p }))} bind:value={province}/>
    <fieldset>
      <legend>Languages you speak</legend>
      {#each got.languages as l (l)}<label class="tick"><input type="checkbox" name="languages" value={l} bind:group={languages}/> {l}</label>{/each}
    </fieldset>
    <p class="small">Leave these empty and nobody sees them. The more you show, the easier it is to guess who you are.</p>
    <SubmitButton label="Save" waiting="Saving…" state={busy ? 'waiting' : 'idle'}/>
    {#if other !== undefined}<button type="button" class="lk-btn ghost wide" data-screen-code="X-11" onclick={() => { province = other ?? ''; other = undefined; failed = ''; if (now === saved) said = 'Kept as it is on your other phone.'; }}>{other ? `Use ${other}` : 'Leave my province off'}</button>{/if}
    <p class="small" role="status">{changed ? failed || 'Not saved yet.' : said}</p>
  </form>
{:else if got.state === 'error'}
  <div class="panel"><p role="status">Your province and languages didn't load.</p><button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button></div>
{/if}

<style>
  .panel { margin: 0; padding: 12px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  legend { padding: 0; font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .tick { min-height: 48px; display: flex; align-items: center; gap: 12px; font-size: calc(15.5px * var(--lk-a)); }
  .tick input { width: 24px; height: 24px; margin: 0; flex: none; accent-color: var(--t-accent); }
  .small { margin: 0; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; min-height: 1.45em; }
</style>
