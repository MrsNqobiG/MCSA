<!-- U3 (UI audit gap 4): one empty state for every list in the look. An icon, one plain line, and the next step when there
     is one (never a step that does not exist). role="status" so a screen reader hears it when a filter empties the list. -->
<script>
  import EmptyCard from './EmptyCard.svelte';
  import Icon from './Icon.svelte';
  /** @type {{ icon: string, text: string, action?: string, cta?: string, onclick?: () => void, href?: string }} */
  let { icon, ...rest } = $props();
</script>

<EmptyCard {...rest}>{#snippet mark()}<Icon name={icon} size={26} />{/snippet}</EmptyCard>
