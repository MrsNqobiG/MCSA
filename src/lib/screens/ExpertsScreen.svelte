<!-- R8: A22 Find an expert in the approved look. Today's words, filters, verified experts and handlers (v). A pro's
     council and registration line and "Free…" are never cut off (7 Nov): they wrap, never ellipsis. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A22 Find an expert" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Find an expert</div><p class="lk-sub">Verified by hand. Free sessions, funded by MCSA.</p></div>
  </div>
  {#if v.expertFilters.length > 1}<div class="lk-seg filters">{#each v.expertFilters as f}<button aria-pressed={f.bg === 'var(--t-text)'} data-action="f.pick" onclick={f.pick}>{f.label}</button>{/each}</div>{/if}
  <div class="lk-scroll" tabindex="0">
    {#if v.expertsSay}<div class="say" data-host="experts-say"><p class="lk-note" role="status">{v.expertsSay === 'loading' ? 'Loading the experts…' : v.expertsSay === 'none' ? 'No checked experts yet. The help numbers are open to you now.' : 'We could not load the experts. Check your signal and try again.'}</p>{#if v.expertsSay === 'error'}<button class="lk-btn ghost" data-action="expertsAgain" onclick={(e) => { /** @type {HTMLElement | null} */ (e.currentTarget.closest(".lk-scroll"))?.focus(); v.expertsAgain(); }}>Try again</button>{:else if v.expertsSay === 'none'}<a class="lk-btn ghost" href="/help" data-sveltekit-reload>See the help numbers</a>{/if}</div>{/if}
    {#each v.expertList as ex}
      <button class="lk-card ex" data-action="ex.open" onclick={ex.open}>
        <img class="lk-av big" src={ex.av} alt="" width="56" height="56" />
        <span class="info">
          <span class="nm"><span class="n">{ex.name}</span><span class="verified">VERIFIED</span></span>
          <span class="role">{ex.role}</span>
          <span class="lk-meta">{ex.langs}{#if ex.isNew}{' · '}<b data-new>New here</b>{/if}</span>
          <span class="next">{ex.next}</span>
        </span>
      </button>
    {/each}
    <p class="lk-note">No ratings and no reviews — men in crisis shouldn't be asked to shop.</p>
  </div>
</div>

<style>
  .say { display: flex; flex-direction: column; align-items: flex-start; gap: var(--rel-sm); padding: 0 20px; }
  .filters { padding: 14px 20px 14px; }
  .filters button { font-family: "DM Sans", system-ui, sans-serif; letter-spacing: 0; font-size: calc(13px * var(--lk-a)); font-weight: 600; padding: 0 14px; white-space: nowrap; }
  .ex { display: flex; gap: var(--rel-md); align-items: flex-start; width: calc(100% - 32px); padding: 18px; border: 0; }
  .big { width: 56px; height: 56px; }
  .info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .nm { display: flex; align-items: center; flex-wrap: wrap; gap: var(--rel-xs); }
  .n { font: 500 calc(22px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); min-width: 0; overflow-wrap: anywhere; } /* J2: a long handle wraps, never clips */
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; text-transform: uppercase; }
  .role { font-weight: 600; font-size: calc(14px * var(--lk-a)); color: var(--t-text); overflow-wrap: anywhere; }
  .next { margin-top: 4px; color: var(--w-ember-text); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); }
</style>
