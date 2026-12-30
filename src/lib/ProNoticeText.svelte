<svelte:options css="injected" />
<!-- PR-01 (F232): the words of the notice for a professional who asks to join, on its page and in the app. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ -->
<script lang="ts">
  interface Notice { purpose: string; why: string[]; items: { what: string; kept: string; who: string; long: string }[]; rights: string[]; watch: { name: string; reads: string; when: string; then: string }[] }
  let { notice, changed = [] }: { notice: Notice; changed?: string[] } = $props();
</script>

<p class="purpose"><b>{notice.purpose}</b></p>
{#each notice.why as t (t)}<p>{t}</p>{/each}
{#if changed.length}<p><b>What changed since you read it:</b> {changed.join(' ')}</p>{/if}
{#each notice.items as i (i.what)}
  <h2>{i.what}</h2>
  <p>{i.kept}</p>
  <p><b>Who can see it:</b> {i.who}</p>
  <p><b>How long:</b> {i.long}</p>
{/each}
<h2>What the system watches once you are verified</h2>
<p>These checks count things. They never read what a man wrote.</p>
{#each notice.watch as w (w.name)}<details><summary>{w.name}</summary><p><b>What it reads:</b> {w.reads}</p><p><b>When it goes off:</b> {w.when}</p><p><b>What happens then:</b> {w.then}</p></details>{/each}
<h2>Your rights</h2>
{#each notice.rights as t (t)}<p>{t}</p>{/each}

<style>
  h2 { margin: 24px 0 0; font-size: 1.15em; }
  p { margin: 8px 0 0; line-height: 1.5; overflow-wrap: anywhere; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; text-decoration: underline; cursor: pointer; }
</style>
