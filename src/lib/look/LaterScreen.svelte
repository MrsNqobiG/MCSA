<!-- F26: a screen in the phone that most men never open (staff, joining as a professional, booking), fetched only when it
     is opened, so a first visit does not pay for it. While it comes, and if it does not, he has Back and Help. F901: and Settings on Profile, his way to Log out. -->
<script>
  import '$lib/look/look.css';
  /** @type {{ load: () => Promise<{ default: import('svelte').Component<{ v: Record<string, unknown> }> }>, v: Record<string, unknown> & { back: () => void, goSettings: () => void, screenId: string } }} */
  let { load, v } = $props();
  // his finger is on Help or Back as the screen arrives: it waits until he lets go, or the tap would be lost with the button
  const settled = async () => { while (document.querySelector('.wait :active')) await new Promise((ok) => setTimeout(ok, 50)); };
  const late = () => Promise.race([load().then(async (m) => { await settled(); return m; }), new Promise((_, no) => setTimeout(no, 12_000))]);
  let screen = $state(late()), tries = 0;
  /** in place first; if that fails too (an old page after an update), the page is opened afresh */
  const again = () => { if (tries++) location.assign('/?screen=' + v.screenId); else screen = late(); };
</script>

{#snippet out()}<div class="lk-chips"><button class="lk-chip" onclick={v.back}>Back</button><a class="lk-chip" href="/help" data-sveltekit-reload>Help</a>{#if v.screenId === 'profile'}<button class="lk-chip" onclick={v.goSettings}>Settings</button>{/if}</div>{/snippet}
{#await screen}
  <div class="lk lk-scroll wait">{@render out()}<p class="lk-note" role="status">Getting this page…</p></div>
{:then M}
  <M.default {v} />
{:catch}
  <div class="lk lk-scroll wait">{@render out()}<p class="lk-note" role="alert">We could not get this page. Check your signal and try again.</p><button class="lk-btn" onclick={again}>Try again</button></div>
{/await}

<style>
  .wait { padding: 48px 20px; }
</style>
