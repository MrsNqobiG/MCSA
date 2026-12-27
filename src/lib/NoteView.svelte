<script lang="ts">
  import { WHEN } from '$lib/sa-time';
  type Part = { label: string; text: string };
  let { note }: { note: { parts: Part[]; later: { parts: Part[]; at: Date }[]; statements: { said: string; at: Date; answer: string | null }[] } } = $props();
</script>

<!-- F352: one signed note, what was added later, and what the man says is wrong. The same for him and for his professional. -->
{#each note.parts.filter((p) => p.text) as p (p.label)}<h3>{p.label}</h3><p class="msg">{p.text}</p>{/each}
{#each note.later as l (l.at)}<div class="after"><h3>Added {WHEN.format(l.at)}</h3><p class="msg">{l.parts[0].text}</p></div>{/each}
{#each note.statements as s (s.at)}<div class="after"><h3>What the man says is wrong, {WHEN.format(s.at)}</h3><p class="msg">{s.said}</p>{#if s.answer}<h3>Why the note stays as it is</h3><p class="msg">{s.answer}</p>{/if}</div>{/each}

<style>
  h3 { font-size: 15px; margin: 8px 0 0; }
  p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .after { border-left: 3px solid var(--ink); padding-left: 12px; }
</style>
