<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import { mockAdapter } from '$adapters/index';
  import { crisisLines } from '$lib/generated/crisis-lines';
  import type { HelpData } from '$contracts/app';
  let data: HelpData = {
    crisisCopy: 'If you might hurt yourself or someone else, or you cannot stay safe right now, please use the fastest safe option available to you.',
    lines: crisisLines.map((line) => ({ ...line, status: 'not yet checked' as const })),
    safetySteps: ['Move closer to another person if you can.', 'Put distance between you and anything you could use to hurt yourself.', 'Call local emergency support or go to the nearest emergency department.']
  };
  let status = 'success';
  onMount(async () => { const result = await mockAdapter.getHelp(); if (result.ok) data = result.data; else status = 'error'; });
</script>

<AppShell active="help" plain>
  <section class="hero" style="padding-bottom: 1.5rem">
    <span class="eyebrow upper">HELP · PLAIN PATH</span>
    <h1 class="display">You do not have to handle this alone.</h1>
    <p>Numbers first. Plain words. No photos. No AI on this path.</p>
  </section>

  {#if status === 'error'}
    <div class="crisis-panel"><h2 class="display">Help could not load.</h2><p>Move closer to another person and use local emergency support if you can.</p></div>
  {:else}
    <section class="crisis-panel" aria-labelledby="crisis-title">
      <div style="margin-bottom: 1.2rem">
        {#each data.lines as line}
          <a class="line-card" href={line.href} rel={line.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
            <strong>{line.name}</strong>
            <div class="line-number">{line.number}</div>
            <span class="muted">{line.what} · {line.status}</span>
          </a>
        {/each}
      </div>
      <span class="unsigned">CLINICIAN-UNSIGNED COPY · SYNTHETIC LINES · NOT YET CHECKED</span>
      <h2 id="crisis-title" class="display" style="margin-top: 1rem">Fastest safe option first.</h2>
      <p>{data.crisisCopy}</p>
    </section>

    <section style="margin-top: 2rem" aria-labelledby="steps-title">
      <div class="section-intro"><div><span class="eyebrow upper">RIGHT NOW</span><h2 id="steps-title" class="display">A few next steps.</h2></div></div>
      <div class="card card-pad list">
        {#each data.safetySteps as step, index}
          <div class="list-item"><div><span class="upper" style="color: var(--glow)">0{index + 1}</span><p style="color: var(--paper); margin-top: 0.25rem">{step}</p></div></div>
        {/each}
      </div>
    </section>
    <a href="/" class="btn btn-secondary" style="margin-top: 1.5rem">Back to MCSA</a>
  {/if}
</AppShell>
