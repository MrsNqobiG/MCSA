<!-- N120 and CP-04: the fields of a lesson. The form itself stays on the page, with the page's guard for no signal. -->
<script lang="ts">
  import { SENSITIVE } from '$lib/lesson-says';
  import type { Lesson, MOST, Words } from '$lib/server/pro-lessons';
  let { l, k, most }: { l: Lesson; k: Words; most: typeof MOST } = $props();
</script>

<input type="hidden" name="version" value={l.version} />
<label>Name<input name="title" maxlength={most.title} required value={k.title} /></label>
<label>The lesson<textarea name="body" rows="12" maxlength={most.body}>{k.body}</textarea></label>
<p>Leave an empty line between parts. At most {most.body} letters. Never write about a man you have seen.</p>
<label>Sources<textarea name="sources" rows="4" maxlength={most.sources}>{k.sources}</textarea></label>
<p>One on each line. Men see them as you type them.</p>
<fieldset><legend>Goals he can start a Plan from</legend>
  <p>Up to {most.goals}, if the lesson can be put to work. Say what, how much and by when. Leave them empty if not.</p>
  <p>Where he should choose for himself, write [number], [day] or [aim], each at most once in a goal: “Walk [number] times by [day]”, or “Take one step towards [aim]”. The aim is something he works towards, from our list, like “a trade or a qualification”. He picks on his phone, and nobody sees what he picked.</p>
  {#each Array.from({ length: most.goals }, (_, i) => i) as i (i)}<label>Goal {i + 1}<input name="goal" maxlength={most.goal} value={k.goals[i] ?? ''} /></label>{/each}</fieldset>
{#if l.marked}<p class="box">Somebody who read it marked it sensitive, so a clinician must look at it too. You can’t take that off.</p>
{:else}<label class="tick"><input type="checkbox" name="sensitive" value="yes" checked={k.sensitive} /> Sensitive: it is about {SENSITIVE}. A clinician must look at it too.</label>{/if}
<button name="do" value="save" class="ghost">Save the draft</button>
<label class="tick"><input type="checkbox" name="signed" value="yes" /> {l.typed ? `${l.partner} said we may use this and its sources, and I typed it in as they gave it.` : 'I wrote this, I may use the sources, and I sign it with my name here.'}</label>
<button name="do" value="sign">{l.typed ? 'Send it to a professional' : 'Sign and send for a second look'}</button>

<style>
  input:not([type='checkbox']), textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
  legend { font-weight: 700; padding: 0; }
  :global(.plain-page .tick) { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  :global(.plain-page .tick input) { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
