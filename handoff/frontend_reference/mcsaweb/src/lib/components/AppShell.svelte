<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '$components/Icon.svelte';
  import { copy } from '$lib/i18n/en';

  export let active: 'home' | 'majita' | 'grow' | 'messages' | 'help' | 'settings' | 'profile' | 'pro' | 'staff' = 'home';
  export let plain = false;
  let dark = true;
  let toast = '';

  const nav = [
    { key: 'majita', href: '/majita', label: copy.nav.majita, icon: 'users' },
    { key: 'grow', href: '/grow', label: copy.nav.betterMan, icon: 'spark' },
    { key: 'help', href: '/help', label: copy.nav.help, icon: 'heart' },
    { key: 'settings', href: '/settings', label: copy.nav.settings, icon: 'menu' },
    { key: 'profile', href: '/profile', label: copy.nav.profile, icon: 'user' }
  ] as const;

  onMount(() => {
    const stored = localStorage.getItem('mcsa-theme');
    dark = stored !== 'light';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  });

  function toggleTheme() {
    dark = !dark;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('mcsa-theme', dark ? 'dark' : 'light');
    toast = dark ? 'Dark theme on.' : 'Light theme on.';
    window.setTimeout(() => (toast = ''), 2200);
  }
</script>

<div class:plain-help={plain} class="page-shell">
  <a class="help-first" href="/help">{copy.help}</a>
  <header class="app-header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="MCSA home">
        <span class="brand-mark" aria-hidden="true">M</span>
        <span class="brand-name">{copy.brand}</span>
      </a>
      <div class="header-actions">
        <a class="btn btn-secondary" href="/help">{copy.help}</a>
        <button class="icon-button" type="button" on:click={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
          <Icon name={dark ? 'sun' : 'moon'} size={18} />
        </button>
      </div>
    </div>
  </header>

  <main id="main-content" class="app-main" tabindex="-1">
    <slot />
  </main>

  {#if !plain}
    <nav class="bottom-nav" aria-label="Main navigation">
      <div class="nav-inner">
        {#each nav as item}
          <a class:active={active === item.key} class="nav-link" href={item.href} aria-current={active === item.key ? 'page' : undefined}>
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </a>
        {/each}
      </div>
    </nav>
  {/if}

  {#if toast}
    <div class="toast" role="status">{toast}</div>
  {/if}
</div>
