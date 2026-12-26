<script lang="ts">
  // X-24 (F257): the layout of every staff page. HelpLink reads this and shows the line under the help link, so help stays first.
  import { setContext, type Snippet } from 'svelte';
  let { data, children }: { data: { staffStatus: { well: boolean; text: string } | null }; children: Snippet } = $props();
  setContext('staff-status', () => data.staffStatus);
</script>

{@render children()}
