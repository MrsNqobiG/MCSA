<!-- MJ-34 Huddle awards. F8 (22 Dec 2026): real, /api/crews/[id]/awards. Opt-in; everyone who opted in gets exactly one; no winner,
     no counts, never who suggested what. Only names a person approved are used. Nothing is shared without his tap. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { refForContent } from '$lib/client-ref.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { awardsOn, crewWhyNot, loadAwards, say } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadAwards>> | null>(null);
  const a = $derived(got?.state === 'ok' ? got.awards : null);
  let busy = $state(false), about = $state(''), value = $state(''), error = $state(''), copied = $state('');
  const refFor = refForContent();
  async function load() { got = null; got = await loadAwards(fetch, id); }
  onMount(() => { void load(); });
  async function turn(on: boolean) {
    if (busy) return;
    busy = true;
    const r = await awardsOn(fetch, id, on);
    if (r.ok) { const again = await loadAwards(fetch, id); if (again.state === 'ok') got = again; else await load(); }
    else toast(crewWhyNot('That was not saved.', r.reason), { kind: 'error' });
    busy = false;
  }
  async function share(name: string) {
    const text = `My crew gave me this: "${name}". Men's Conference SA`;
    copied = '';
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); copied = 'Copied. Paste it where you want it.';
    } catch (e) { if ((e as Error)?.name !== 'AbortError') copied = "Your phone didn't let us share it."; }
  }
  async function comment(e: SubmitEvent) {
    e.preventDefault();
    const line = value.trim();
    if (busy) return;
    if (!line) { error = 'Write something first.'; return; }
    busy = true; error = '';
    const body = `To ${about}: ${line}`; // no word about awards: men who don't take part read the chat too
    const r = await say(fetch, id, body, refFor(body));
    if (r.ok) { value = ''; about = ''; toast('Sent to your crew chat.', { kind: 'done' }); } else error = crewWhyNot('Not sent. Your words are still here.', r.reason);
    busy = false;
  }
  const date = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' });
</script>

<svelte:head><title>Huddle awards · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="awards" data-screen-code="MJ-34" data-state={got?.state ?? 'loading'} data-awards={a?.state}>
    <h1>Huddle awards</h1>
    <p class="lede">Once a month, every man who takes part gets one. Nobody wins and nobody is left out.</p>
    {#if a}
      <section class="panel" aria-labelledby="mj34-p">
        <h2 id="mj34-p">Taking part</h2>
        <Toggle label="Take part in awards" detail="Off removes your award and your suggestions." disabled={busy} bind:checked={() => a.on, (v) => void turn(v)}/>
        <p>The men who take part see each other and each other's award. Nobody sees who suggested what.</p>
      </section>
      {#if a.state === 'no_names'}<p class="panel" role="status">Awards have not started yet. A person reads every award name before we use it.</p>
      {:else if a.state === 'few_men'}<p class="panel" role="status">Awards start when at least {CREWS_COMMUNITY.crews.awardsMinMen} men take part. With fewer, you could guess who suggested what.</p>
      {:else if a.state === 'group_off'}<p class="panel" role="status">This crew has a private theme, so awards start only when more than half of you, and at least {CREWS_COMMUNITY.crews.awardsMinMen}, switch them on.</p>
      {:else if a.state === 'on'}
        <section class="panel" aria-labelledby="mj34-m">
          <h2 id="mj34-m">This month</h2>
          <ul class="list">
            {#each a.given as g (g.handle)}
              <li data-award={g.me ? 'me' : g.handle}><p class="by">{g.me ? 'You' : g.handle}</p><p class="name">{g.name}</p>
                {#if g.me}<button type="button" class="lk-btn sm ghost" data-action="mj34.share" onclick={() => share(g.name)}>Share mine</button><p class="small" role="status">{copied}</p>
                {:else}<button type="button" class="lk-btn sm ghost" aria-label="Say something about {g.handle}'s award" onclick={() => { about = g.handle; error = ''; }}>Say something</button>
                  {#if about === g.handle}<form class="lk-form" onsubmit={comment} novalidate><Field name="awardComment" label="To {g.handle}, in the crew chat" maxlength={200} error={error || undefined} bind:value/><button type="submit" class="lk-btn sm" disabled={busy}>Send</button></form>{/if}{/if}
              </li>
            {:else}<li>No awards this month. The next ones come on {date(a.next)}.</li>{/each}
          </ul>
          {#if a.given.length && !a.given.some((g) => g.me)}<p class="small">You joined in after this month's awards. Yours comes on {date(a.next)}.</p>{/if}
        </section>
        <a class="lk-btn wide" href="/crews/{id}/awards/suggest">Suggest awards for {date(a.next)}</a>
      {/if}
    {:else}<PageState state={got?.state ?? 'loading'} what="the awards" retry={load} gone="You are not in this crew."/>{/if}
    <p class="small"><a href="/crews/{id}">Back to the crew</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .awards { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .list li { padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: calc(15px * var(--lk-a)); }
  .list .by { font-size: calc(13px * var(--lk-a)); font-weight: 700; }
  .list .name { font: 500 calc(19px * var(--lk-a)) / 1.25 var(--lk-display); }
  .list form { width: 100%; }
  .list li > button { background: var(--t-surface); }
</style>
