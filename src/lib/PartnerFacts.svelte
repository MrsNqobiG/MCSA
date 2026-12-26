<!-- F268: a listing as men read it, for the partner and the admin who checks it. Plain words only. -->
<script lang="ts">
  import { PARTNERS_CONFIG, categoryLabel } from '$lib/partners.js';
  import type { Partner } from '$lib/server/partners';
  let { p }: { p: Partner } = $props();
  const rows = $derived([['Kind', categoryLabel(p.kind)], ['What is offered', p.offer], ['Cost', p.cost], ['Province', p.province], ['Languages', p.languages.join(', ')], ['Body, seen by admins only', p.body || 'None named']]);
</script>

<p><b>{PARTNERS_CONFIG.notHealthProfessionalLabel}</b></p>
<dl>{#each rows as [t, d] (t)}<div><dt>{t}</dt><dd>{d || 'Not filled in yet'}</dd></div>{/each}</dl>

<style>
  dl { margin: 0; } dl div { padding: 10px 0; border-bottom: 1px solid var(--line); }
  dt { font-weight: 700; font-size: 13px; } dd { margin: 2px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
</style>
