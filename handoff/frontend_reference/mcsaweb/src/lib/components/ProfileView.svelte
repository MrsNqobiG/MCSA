<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$components/AppShell.svelte';
  import { mockAdapter } from '$adapters/index';
  import { copy, languages } from '$lib/i18n/en';
  import type { ProfileData } from '$contracts/app';
  export let active: 'profile' | 'settings' = 'profile';
  let data: ProfileData | null = null;
  let status = 'loading';
  let toast = '';
  onMount(async () => { const result = await mockAdapter.getProfile(); if (result.ok) { data = result.data; status = 'success'; } else status = 'error'; });
  function notice(message: string) { toast = message; window.setTimeout(() => (toast = ''), 2400); }
</script>

<AppShell {active}>
  <section class="hero">
    <span class="eyebrow upper">06 · YOU</span>
    <h1 class="display">Your space, your pace.</h1>
    <p>Keep your handle, your boundaries, and your way of showing up in your hands.</p>
  </section>

  {#if status === 'loading'}
    <div class="empty-state">Opening your space...</div>
  {:else if status === 'error'}
    <div class="empty-state">Your settings are safe. We could not load the demo view.</div>
  {:else if data}
    <section class="card card-pad" aria-labelledby="identity-title">
      <span class="demo-badge">{copy.demo}</span>
      <h2 id="identity-title" class="display" style="font-size: 3rem; margin-top: 0.9rem">{data.handle}</h2>
      <p class="card-copy">{data.memberSince}</p>
      <p style="color: var(--paper); max-width: 34rem">{data.privacyNote}</p>
      <button class="btn btn-secondary" type="button" on:click={() => notice('Handle editing is a placeholder until the backend contract is attached.')}>Edit handle</button>
    </section>

    <section style="margin-top: 3.4rem" aria-labelledby="settings-title">
      <div class="section-intro"><div><span class="eyebrow upper">SETTINGS</span><h2 id="settings-title" class="display">Keep it yours.</h2></div></div>
      <div class="card card-pad list">
        {#each data.preferences as preference}
          <button type="button" class="list-item" style="width: 100%; padding-left: 0; padding-right: 0; background: transparent; color: inherit; border-top: 0; border-left: 0; border-right: 0; text-align: left" on:click={() => notice(`${preference.label} is ready for the backend contract.`)}>
            <div><h3>{preference.label}</h3><p>{preference.detail}</p></div><span class="list-side">{preference.value} ↗</span>
          </button>
        {/each}
      </div>
    </section>

    <section style="margin-top: 2.6rem" aria-labelledby="language-title">
      <div class="section-intro"><div><span class="eyebrow upper">LANGUAGE</span><h2 id="language-title" class="display">Speak your way.</h2></div></div>
      <div class="card card-pad">
        <div class="list">
          {#each languages as language}
            <button type="button" class="list-item" style="background: transparent; color: inherit; border-top: 0; border-left: 0; border-right: 0; text-align: left" on:click={() => notice(language.status === 'ready' ? 'English is active.' : `${language.label} is incomplete · EN`) }>
              <span>{language.label}</span><span class="list-side">{language.status === 'ready' ? 'ACTIVE' : '· EN'}</span>
            </button>
          {/each}
        </div>
      </div>
    </section>
  {/if}
</AppShell>

{#if toast}<div class="toast" role="status">{toast}</div>{/if}
