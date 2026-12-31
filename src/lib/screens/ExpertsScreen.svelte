<svelte:options css="injected" />
<!-- R8: A22 Find an expert in the approved look. Today's words, filters, verified experts and handlers (v). A pro's
     council and registration line and "Free…" are never cut off (7 Nov): they wrap, never ellipsis. -->
<script module>
  let topic = $state(''), man = $state(false); // so it is still there when he comes back from a profile; gone with the page
</script>
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import { TOPICS, withTopic } from '$lib/expert-topics.js';
  /** @typedef {{ open: () => void, name: string, role: string, av: string, langs: string, next: string, topics?: string[], man?: boolean, isNew?: boolean, real?: { name: string, council: string, number: string } | null }} Pro */
  let { v } = $props();
  const shown = $derived(withTopic(/** @type {Pro[]} */ (v.expertList), topic, man));
</script>

<div class="lk lk-open" data-screen-label="A22 Find an expert" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Find an expert</div><p class="lk-sub">Verified by hand. Free sessions, funded by MCSA.</p></div>
  </div>
  {#if v.expertFilters.length > 1}<div class="lk-seg filters">{#each v.expertFilters as f}<button aria-pressed={f.bg === 'var(--t-text)'} data-action="f.pick" onclick={f.pick}>{f.label}</button>{/each}</div>{/if}
  <div class="lk-scroll" tabindex="0">
    {#if v.expertsSay}<div class="say" data-host="experts-say"><p class="lk-note" role="status">{v.expertsSay === 'loading' ? 'Loading the experts…' : v.expertsSay === 'none' ? 'No checked experts yet. The help numbers are open to you now.' : 'We could not load the experts. Check your signal and try again.'}</p>{#if v.expertsSay === 'error'}<button class="lk-btn ghost" data-action="expertsAgain" onclick={(e) => { /** @type {HTMLElement | null} */ (e.currentTarget.closest(".lk-scroll"))?.focus(); v.expertsAgain(); }}>Try again</button>{:else if v.expertsSay === 'none'}<a class="lk-btn ghost" href="/help" data-sveltekit-reload>See the help numbers</a>{/if}</div>{/if}
    {#if v.expertFilters.length && !v.expertsSay}
      <label class="topic"><span>What do you want help with?</span><select data-host="topic" bind:value={topic}><option value="">Anything</option>{#each TOPICS as t}<option value={t}>{t}</option>{/each}</select></label>
      <label class="man"><input type="checkbox" data-host="man" bind:checked={man} /> I would rather talk to a man</label>
      <p class="lk-note" data-host="topic-note">What you pick stays on your phone.</p><p class="lk-note"><a class="danger" href="/help" data-sveltekit-reload>In danger now? Get help</a></p>
      {#if !shown.length}<div class="say" data-host="nobody"><p class="lk-note" role="status">{man ? 'Nobody here fits what you picked yet.' : 'Nobody here ticked that yet.'} Everyone is still open to you.</p><button class="lk-btn ghost" data-action="everyone" onclick={(e) => { /** @type {HTMLElement | null} */ (e.currentTarget.closest('.lk-scroll'))?.focus(); topic = ''; man = false; v.expertFilters[0].pick(); }}>Show everyone</button></div>{/if}
    {/if}
    {#each shown as ex}
      <button class="ex" data-action="ex.open" onclick={ex.open}>
        <img class="lk-av big" src={ex.av} alt="" width="72" height="72" />
        <span class="info">
          <span class="nm"><span class="n">{ex.real?.name ?? ex.name}</span><span class="verified">VERIFIED{ex.real ? ` · ${ex.real.council}` : ''}</span></span>
          <span class="role">{ex.role}{ex.real ? ` · here as ${ex.name}` : ''}</span>
          <span class="lk-meta">{ex.langs}{#if ex.isNew}{' · '}<b data-new>New here</b>{/if}</span>
          {#if ex.topics?.length}<span class="lk-meta" data-host="topics">Can help with: {ex.topics.join(', ')}</span>{/if}
          <span class="next">{ex.next}</span>
        </span>
      </button>
    {/each}
    <p class="lk-note">No ratings and no reviews — men in crisis shouldn't be asked to shop.</p>
  </div>
</div>

<style>
  .danger { min-height: 48px; display: inline-flex; align-items: center; }
  .filters { padding: 14px var(--lk-m); }
  .lk-bar .lk-title { font-size: min(calc(38px * var(--lk-a)), 13vw); overflow-wrap: anywhere; }
  .say { display: flex; flex-direction: column; align-items: flex-start; gap: var(--rel-sm); padding: 0 var(--lk-m); }
  .filters button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; white-space: nowrap; }
  .ex { display: flex; gap: var(--rel-md); align-items: flex-start; width: calc(100% - 2 * var(--lk-m)); margin-inline: var(--lk-m); padding: 20px 0; border: 0; border-top: 1px solid var(--lk-hair); background: transparent; text-align: left; }
  .big { width: 72px; height: 72px; }
  .info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .nm { display: flex; align-items: center; flex-wrap: wrap; gap: var(--rel-xs); }
  .n { font: 500 calc(28px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); min-width: 0; overflow-wrap: anywhere; } /* J2: a long handle wraps, never clips */
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; text-transform: uppercase; }
  .role { font-weight: 600; font-size: calc(14px * var(--lk-a)); color: var(--t-text); overflow-wrap: anywhere; }
  .next { margin-top: 4px; color: var(--w-ember-text); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
  .topic { display: flex; flex-direction: column; gap: 6px; padding: 14px var(--lk-m) 0; font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .topic select { width: 100%; min-height: 48px; padding: 0 12px; border: 1px solid var(--t-line); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: 500 calc(16px * var(--lk-a)) "DM Sans", system-ui, sans-serif; }
  .man { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 var(--lk-m); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .man input { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
</style>
