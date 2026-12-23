<!-- ON-11 Pick your avatar (layout first drafted by Gemini, batch 03; recovered 23 Dec 2026, G44). No picture is made for
     him: his words are matched on the phone against the ready-made set (avatar-describe.js) and go nowhere. "This is me"
     saves only the picture's number (POST /api/profile/avatar), and moves on only once the server has kept it. -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import { matchAvatars } from '$lib/avatar-describe.js';
  import { AVATAR_FLOW_CONFIG, saveAvatarChoice } from '$lib/avatar-flow.js';

  const copy = AVATAR_FLOW_CONFIG.on12;
  const SIZES = [[36, 'Feed'], [56, 'Fireside'], [88, 'Profile']] as const;
  let words = $state('');
  let result = $state<ReturnType<typeof matchAvatars> | null>(null);
  let chosen = $state(0);
  let ready = $state(false);
  let saving = $state(false);
  let outcome = $state<'' | 'signed_out' | 'failed'>('');
  const pick = $derived(result?.picks.find((p) => p.n === chosen));
  onMount(() => { ready = true; });

  function find(e: SubmitEvent) {
    e.preventDefault();
    result = matchAvatars(words);
    chosen = result.picks[0].n;
    outcome = '';
  }
  async function save() {
    if (saving || !pick) return;
    saving = true;
    outcome = '';
    const r = await saveAvatarChoice(pick.n);
    saving = false;
    if (r === 'saved') await goto(`/avatar/scene?avatar=${pick.n}&saved=1`);
    else outcome = r;
  }
</script>

<svelte:head><title>Pick your avatar · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="pick" data-screen-code="ON-11">
    <h1>Pick your avatar</h1>
    <p class="lede">Say what he looks like and see the closest ready-made pictures. None is made for you. What you type stays on this phone.</p>
    <form onsubmit={find}>
      <Field bind:value={words} label="What does he look like?" hint="Dreads and a beard, or grey hair and glasses" name="words" maxlength={300} />
      <button type="submit" class="lk-btn wide" disabled={!ready}>Find my avatar</button>
    </form>
    {#if result && pick}
      <fieldset>
        <legend>{result.matched ? 'Closest to what you said' : 'Nothing matched those words. Pick one anyway, or try other words.'}</legend>
        {#each result.picks as p (p.n)}
          <label><input type="radio" name="avatar" value={p.n} bind:group={chosen} /><img src={p.src} alt="" width="72" height="72" /><span>{p.alt}</span></label>
        {/each}
      </fieldset>
      <section aria-labelledby="on11-sizes">
        <h2 id="on11-sizes">How it looks in the app</h2>
        <div class="sizes">{#each SIZES as [px, where] (px)}<figure><img src={pick.src} alt="" width={px} height={px} /><figcaption>{where}</figcaption></figure>{/each}</div>
      </section>
      <button type="button" class="lk-btn wide" data-save disabled={saving} onclick={save}>{saving ? copy.savingLabel : 'This is me'}</button>
      <p role="status">{outcome === 'signed_out' ? copy.signedOutNote : outcome === 'failed' ? copy.failedNote : ''}</p>
      {#if outcome === 'signed_out'}<p><a class="back" href="/signin">Sign in</a></p>{/if}
    {/if}
    <p><a class="back" href="/avatar/making" data-making-link>Why nothing is drawn from your words yet</a></p>
    <p><a class="back" href="/avatar/gallery">See all the ready-made ones</a></p>
  </main>
</LookPage>

<style>
  .pick, form { display: flex; flex-direction: column; gap: var(--rel-md); }
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  legend { padding: 0 0 10px; font-weight: 700; }
  label { display: flex; align-items: center; gap: 12px; min-height: 88px; margin-bottom: 8px; padding: 8px 12px; border-radius: var(--lk-radius-card); background: var(--t-surface); cursor: pointer; }
  label:has(:checked) { box-shadow: inset 0 0 0 2px var(--w-ember); }
  label:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  input[type='radio'] { width: 24px; height: 24px; flex: none; accent-color: var(--w-ember); }
  img { flex: none; border-radius: 50%; }
  h2 { margin: 0 0 10px; font-size: calc(18px * var(--lk-a)); }
  .sizes { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 20px; }
  figure { margin: 0; text-align: center; }
  figcaption { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
