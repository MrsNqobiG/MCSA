<!-- MS-06 Message actions. F18: his own message can be changed (for a short time), deleted or copied; the other man's can be
     copied or reported. A menu only: the conversation page does the work. -->
<script lang="ts">
  import Icon from '$lib/look/Icon.svelte';
  import { Sheet } from '$lib/look/kit/index.js';
  import type { Message } from '$lib/talk-client';

  let { open = $bindable(false), message, canEdit, handle, onedit, ondelete, oncopy, onreport }: {
    open?: boolean; message: Message | null; canEdit: boolean; handle: string; onedit: () => void; ondelete: () => void; oncopy: () => void; onreport: () => void;
  } = $props();
  const sheet = $derived({ title: message?.mine ? 'Your message' : `${handle}'s message`, description: 'What would you like to do?' });
  const pick = (job: () => void) => () => { open = false; job(); };
</script>

<Sheet bind:open {...sheet}>
  <div class="acts" data-screen-code="MS-06">
    {#if message?.mine}
      {#if canEdit}<button type="button" onclick={pick(onedit)}><Icon name="pencil" size={18} /><span>Edit message</span></button>{/if}
      <button type="button" onclick={pick(ondelete)}><Icon name="trash-2" size={18} /><span>Delete message</span></button>
      <button type="button" onclick={pick(oncopy)}><Icon name="copy" size={18} /><span>Copy the words</span></button>
    {:else}
      <button type="button" onclick={pick(oncopy)}><Icon name="copy" size={18} /><span>Copy the words</span></button>
      <a href="/worried?from=message&handle={encodeURIComponent(handle)}"><Icon name="heart-handshake" size={18} /><span>I'm worried about him</span></a>
      <button type="button" onclick={pick(onreport)}><Icon name="flag" size={18} /><span>Report a rule break</span></button>
    {/if}
  </div>
</Sheet>

<style>
  .acts { display: flex; flex-direction: column; }
  .acts > * { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 10px 4px; border: 0; border-top: 1px solid var(--t-line); background: none; color: var(--t-text); font: inherit; font-weight: 700; text-align: left; text-decoration: none; cursor: pointer; }
  .acts > :first-child { border-top: 0; }
</style>
