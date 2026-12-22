<!-- K1: tabs. Arrow keys move between them, the chosen one is announced (Bits UI); the look's tracked labels, the chosen
     one bold with an ember rule (meaning never by colour alone). Each tab's panel is a snippet named in `panels`. -->
<script>
  import { Tabs } from 'bits-ui';
  /** @type {{ value?: string, label: string, tabs: { value: string, label: string }[], panel: import('svelte').Snippet<[string]> }} */
  let { value = $bindable(), label, tabs, panel } = $props();
  if (value === undefined) value = tabs[0]?.value;
</script>

<Tabs.Root bind:value class="lk-tabs" data-kit="tabs">
  <Tabs.List aria-label={label}>
    {#each tabs as t (t.value)}<Tabs.Trigger value={t.value}>{t.label}</Tabs.Trigger>{/each}
  </Tabs.List>
  {#each tabs as t (t.value)}<Tabs.Content value={t.value}>{@render panel(t.value)}</Tabs.Content>{/each}
</Tabs.Root>
