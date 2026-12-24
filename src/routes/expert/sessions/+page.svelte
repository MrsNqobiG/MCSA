<!-- N46 Bookings list, with the booking half of N45 Availability (idea from Gemini, batch 14; rebuilt 24 Dec 2026, G58).
     Everything is read from the server and the forms work without JavaScript. Gemini's page had open hours, a buffer, a cap
     and "Save availability" that saved nothing: no professional can set hours yet, so the page says that. Plain copy. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
</script>

<svelte:head><title>Your sessions · Expert</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="N46">
    <h1>Your sessions</h1>
    <p class="lede">You see each man's username, the day, the time and how he wants to talk. Nothing else is kept with a booking.</p>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    {#if form?.done}<p role="status">{form.done === 'confirmed' ? 'Session confirmed.' : 'Request declined.'}</p>{/if}

    <section aria-labelledby="n46-wait">
      <h2 id="n46-wait">Waiting for your answer</h2>
      {#if data.waiting.length === 0}<p class="empty">No requests waiting.</p>{/if}
      <ul>
        {#each data.waiting as b (b.id)}
          <li class="card">
            <p><strong>{b.handle}</strong><br />{b.when} · {b.mode}</p>
            {#if b.past}<p class="small">This time has passed.</p>{/if}
            <form method="POST" action="?/decide">
              <input type="hidden" name="id" value={b.id} />
              {#if !b.past}<button class="primary" name="decision" value="confirmed" aria-label="Confirm {b.handle}, {b.when}">Confirm</button>{/if}
              <button class="ghost" name="decision" value="declined" aria-label="Decline {b.handle}, {b.when}">Decline</button>
            </form>
          </li>
        {/each}
      </ul>
    </section>

    <section aria-labelledby="n46-next">
      <h2 id="n46-next">Confirmed</h2>
      {#if data.coming.length === 0}<p class="empty">No confirmed sessions coming up.</p>{/if}
      <ul>
        {#each data.coming as b (b.id)}<li class="card"><p><strong>{b.handle}</strong><br />{b.when} · {b.mode}</p></li>{/each}
      </ul>
      <p class="small">The app can't carry a call or video yet. If he messages you, agree there how the session will happen. You can't write to him first.</p>
    </section>

    {#if data.past.length}
      <details>
        <summary>Past sessions ({data.past.length})</summary>
        <ul>{#each data.past as b (b.id)}<li class="card"><p><strong>{b.handle}</strong><br />{b.when} · {b.mode}</p></li>{/each}</ul>
      </details>
    {/if}
    {#if data.full}<p class="small">Only 50 bookings can be shown, so some may be missing here.</p>{/if}

    <section aria-labelledby="n45-open" data-screen-code="N45">
      <h2 id="n45-open">Times men can ask for</h2>
      <p>You can't set your own hours yet. Men can ask for any time below, so decline the ones you can't do.</p>
      <ul class="days">
        {#each data.days as d (d.date)}<li><strong>{d.label}</strong> <span>{d.times.length ? d.times.join(', ') : 'Nothing open'}</span></li>{/each}
      </ul>
    </section>
    <nav aria-label="More for professionals">
      <a href="/expert/prepare" data-sveltekit-reload>Before you start a session</a>
      <a href="/expert/questions" data-sveltekit-reload>Questions for you</a>
      <a href="/expert/task" data-sveltekit-reload>Offer a task</a>
      <details>
        <summary>More pages to try (demos)</summary>
        <a href="/expert/demo/answer" data-sveltekit-reload>Answer a question</a>
        <a href="/expert/demo/booking-change" data-sveltekit-reload>Move or cancel a session</a>
        <a href="/expert/demo/his-details" data-sveltekit-reload>Details he shared with you</a>
        <a href="/expert/demo/his-tools" data-sveltekit-reload>The tools he uses</a>
        <a href="/expert/demo/notes" data-sveltekit-reload>Session notes</a>
        <a href="/expert/demo/lessons" data-sveltekit-reload>Your lessons</a>
        <a href="/expert/demo/breaks" data-sveltekit-reload>Take a break</a>
        <a href="/expert/demo/ratings" data-sveltekit-reload>Ratings and thanks</a>
        <a href="/expert/demo/pause" data-sveltekit-reload>Pause or step back</a>
      </details>
    </nav>
    <a class="ghost" href="/expert" data-sveltekit-reload>Expert desk and on-call</a>
  </main>
</LookPage>

<style>
  section, details { display: flex; flex-direction: column; gap: 10px; }
  h2, p { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .card { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; overflow-wrap: anywhere; }
  form { display: flex; flex-direction: column; gap: 8px; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; cursor: pointer; }
  nav, nav details { display: flex; flex-direction: column; gap: 0; }
  nav a { min-height: 48px; display: flex; align-items: center; font-weight: 700; }
  .days li { display: flex; gap: 12px; }
  .days strong { flex: 0 0 64px; }
</style>
