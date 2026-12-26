<!-- N123 and CP-02: the fields of a listing. The form itself stays on the page, with the page's guard for no signal. -->
<script lang="ts">
  import { PARTNERS_CONFIG } from '$lib/partners.js';
  import type { Listing, MOST } from '$lib/server/partners';
  let { k, version, most, languages, provinces }: { k: Listing; version: number; most: typeof MOST; languages: readonly string[]; provinces: readonly string[] } = $props();
</script>

<input type="hidden" name="version" value={version} />
<p class="box">Men always see “{PARTNERS_CONFIG.notHealthProfessionalLabel}” with the listing. It can’t be taken off.</p>
<label>Name men see<input name="name" required maxlength={most.name} value={k.name} /></label>
<label>Kind of partner<select name="kind"><option value="">Choose one</option>{#each PARTNERS_CONFIG.categories as c (c.value)}<option value={c.value} selected={k.kind === c.value}>{c.label}</option>{/each}</select></label>
<label>What you offer<textarea name="offer" rows="4" maxlength={most.offer}>{k.offer}</textarea></label>
<p>No phone numbers, links, email addresses or other apps. Never say you can cure an illness.</p>
<label>What it costs<input name="cost" maxlength={most.cost} value={k.cost} /></label>
<label>Province<select name="province"><option value="">Choose one</option>{#each provinces as p (p)}<option selected={k.province === p}>{p}</option>{/each}</select></label>
<fieldset><legend>Languages</legend>{#each languages as l (l)}<label class="tick"><input type="checkbox" name="language" value={l} checked={k.languages.includes(l)} /> {l}</label>{/each}</fieldset>
<label>A body you belong to, and your number there (if you have one)<input name="body" maxlength={most.body} value={k.body} /></label>
<p>Only admins see the body. They check with it. Never type an ID number here.</p>

<style>
  input:not([type='checkbox']), textarea, select { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 700; padding: 0; }
  :global(.plain-page .tick) { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  :global(.plain-page .tick input) { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
