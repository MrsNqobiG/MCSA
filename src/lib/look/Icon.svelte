<!-- R2: one outline icon set, one stroke width (7 Nov: "One icon set, one stroke width, outline everywhere; filled only
     for the active tab"). Paths: Lucide (ISC; licence in ./ICONS-LICENSE.txt), kept as data and drawn as elements, so no
     raw HTML is ever rendered (the no-raw-html audit). Always aria-hidden: the control around it carries the words. -->
<script>
  import { EXTRA } from './icons.extra.js'; // K1: more Lucide outlines, generated (tools/gen-ui-icons.mjs); the hand-tuned set wins on a shared name
  import { FIRST } from './icons.first.js';
  import Outline from './Outline.svelte';
  /** @type {{ name: string, size?: number, filled?: boolean }} */
  let { name, size, filled } = $props();
</script>

<Outline shapes={FIRST[name] ?? EXTRA[name]} {size} {filled} />
