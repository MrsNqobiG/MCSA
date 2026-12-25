<script lang="ts">
  // L432 — Admin home (new). Website look via the generated --w-*/--t-* tokens and the three fonts; .adm- prefixes so
  // nothing collides with the redesign session's .lk- classes (switched to those on the final merge). Help comes first.
  // Each row links to a tool that already works; the live numbers are real, the rest are honest links. Three list
  // states are not needed here (a fixed set of tools), but every row says what it is and where it goes.
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();

  const safety = $derived([
    { href: '/staff/status', title: 'How MCSA is doing', what: data.status.text, live: !data.status.well },
    { href: '/admin/health', title: 'System health', what: "What the app's own checks found, and the help card on men's phones.", live: false },
    { href: '/admin/clinical', title: 'What a clinician must sign', what: 'Every rule and set of words, signed or not.', live: false },
    { href: '/admin/chain', title: 'Audit chain', what: 'Walk the whole hash-chained log and show intact or broken.' },
    { href: '/admin/decrypt', title: 'Decryption monitor', what: data.holds ? `${data.holds} read${data.holds === 1 ? '' : 's'} held for review. ${data.readsToday} today.` : `${data.readsToday} read${data.readsToday === 1 ? '' : 's'} of a record today. None held.`, live: true },
    { href: '/admin/security', title: 'Security console', what: 'Fixed rules act, AI only flags. Help is never touched, even in a lockdown.' }
  ]);
  // J1 (review): sign-in lands here, so the desk leads on to the queues and back to the app. Links only: each page checks the role.
  const queues = [
    { href: '/moderate', title: 'Moderator desk', what: 'Reports, rally requests and Fireside requests.', live: false },
    { href: '/review', title: 'Distress queue', what: 'Posts a person must look at. Kept apart from reports.', live: false },
    { href: '/', title: 'Back to the app', what: 'The rooms, as members see them.', live: false }
  ];
  const people = $derived([
    { href: '/admin/fund', title: "Brother's fund", what: data.fundWaiting ? `${data.fundWaiting} waiting for an answer.` : 'Nobody waiting.', live: data.fundWaiting > 0 },
    { href: '/admin/awards', title: 'Course awards', what: 'Open or close the vote. Counts stay here.', live: false },
    { href: '/admin/sponsors', title: 'Sponsors', what: 'Add a sponsor, issue codes, count sessions left.', live: false },
    { href: '/admin/sessions', title: 'Sessions', what: data.sessionsWaiting ? `${data.sessionsWaiting} waiting too long for a professional.` : 'No request is waiting too long.', live: data.sessionsWaiting > 0 },
    { href: '/admin/contact', title: 'Messages to the team', what: data.contactWaiting ? `${data.contactWaiting} waiting for an answer.` : 'Nobody is waiting.', live: data.contactWaiting > 0 },
    { href: '/admin/grootmen', title: 'Grootmen', what: `${data.menWaiting === 1 ? '1 man is' : `${data.menWaiting} men are`} waiting for a suggestion. ${data.menWithoutGrootman === 1 ? '1 has' : `${data.menWithoutGrootman} have`} a grootman on a break.`, live: data.menWaiting + data.menWithoutGrootman > 0 },
    { href: '/admin/goodbyes', title: 'What men said when they left', what: data.goodbyes ? `${data.goodbyes} to read. No names.` : 'Nothing to read.', live: data.goodbyes > 0 },
    { href: '/verify', title: 'Experts waiting for a check', what: data.pendingExperts ? `${data.pendingExperts} application${data.pendingExperts === 1 ? '' : 's'} waiting for a person.` : 'None waiting. A person verifies every expert.', live: true },
    { href: '/admin/events', title: 'Events', what: 'Post an event, call one off, and see how many are coming.', live: false },
    { href: '/admin/log', title: 'The log', what: 'What staff and the system did, newest first. No names.', live: false },
    { href: '/admin/break-glass', title: 'Opened when normally closed', what: data.breakGlass.n ? `${data.breakGlass.n} to look at.${data.breakGlass.late ? ' One has waited too long.' : ''}` : 'Nothing to look at.', live: data.breakGlass.n > 0 },
    { href: '/moderate/bans', title: 'Bans', what: data.bans ? `${data.bans} waiting for an admin.` : 'Nothing is waiting.', live: data.bans > 0 },
    { href: '/admin/approvals', title: 'Things that need two admins', what: data.approvals ? `${data.approvals} waiting for a yes or a no.` : 'Nothing is waiting.', live: data.approvals > 0 },
    { href: '/admin/transparency', title: 'Transparency report', what: 'How often staff stepped in, one quarter at a time. Totals only.', live: false },
    { href: '/admin/access', title: 'Who has access', what: data.looksWaiting ? `${data.looksWaiting} asking for a second look at a role that was taken away.` : 'Every staff role, when it was last used, and registrations to look up again.', live: data.looksWaiting > 0 },
    { href: '/admin/pilot', title: 'Who to ask about the pilot', what: 'Staff who said yes to being asked.', live: false },
    { href: '/admin/settings', title: 'Numbers the app runs on', what: 'Limits and waiting times, what is still open, and how men earn Man Power.', live: false },
    { href: '/staff/shift', title: 'Your shift', what: 'Start and end a shift, what is waiting, and notes from earlier shifts.', live: false },
    { href: '/staff/record', title: 'My record', what: 'What is written down about your own work.', live: false },
    { href: '/expert/alerts', title: 'Phone alerts', what: 'Your own phones, and who on call has none set up.', live: false }
  ]);
</script>

<svelte:head><title>Admin · Men's Conference SA</title></svelte:head>

<HelpLink />

<div class="phone page">
<main class="adm">
  <p class="adm-eyebrow">Admin</p>
  <h1 class="adm-h1">The house tonight</h1>
  <p class="adm-lede">Everything here is counts and states, never a man's words.</p>

  <section aria-labelledby="adm-safety">
    <h2 id="adm-safety" class="adm-lab">Safety and trust</h2>
    <ul class="adm-rows">
      {#each safety as r (r.href)}
        <li><a class="adm-row" href={r.href} data-sveltekit-reload>
          <span class="adm-dot" class:adm-live={r.live}></span>
          <span class="adm-tx"><b>{r.title}</b><span>{r.what}</span></span>
          <svg class="adm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="adm-people">
    <h2 id="adm-people" class="adm-lab">People</h2>
    <ul class="adm-rows">
      {#each people as r (r.href)}
        <li><a class="adm-row" href={r.href} data-sveltekit-reload>
          <span class="adm-dot" class:adm-live={r.live}></span>
          <span class="adm-tx"><b>{r.title}</b><span>{r.what}</span></span>
          <svg class="adm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="adm-queues">
    <h2 id="adm-queues" class="adm-lab">Queues and the app</h2>
    <ul class="adm-rows">
      {#each queues as r (r.href)}
        <li><a class="adm-row" href={r.href} data-sveltekit-reload>
          <span class="adm-dot" class:adm-live={r.live}></span>
          <span class="adm-tx"><b>{r.title}</b><span>{r.what}</span></span>
          <svg class="adm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>
      {/each}
    </ul>
  </section>
</main>
</div>

<style>
  .page { min-height: 100vh; background: var(--w-ink); }
  .adm { max-width: 640px; margin: 0 auto; padding: 8px 18px 48px;
    font-family: 'DM Sans', system-ui, sans-serif; color: var(--w-paper); }
  .adm-eyebrow { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 12px; color: var(--w-ember-text); margin: 18px 0 0; }
  .adm-h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; font-size: 40px; line-height: 1; margin: 0.12em 0 0; }
  .adm-lede { color: var(--w-sand); font-size: 15px; margin: 0.5em 0 0; }
  .adm-lab { font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.16em; font-size: 11px; color: var(--w-muted); font-weight: 700; margin: 30px 0 2px; }
  .adm-rows { list-style: none; padding: 0; margin: 0; }
  .adm-row { display: flex; align-items: center; gap: 14px; padding: 16px 2px; border-bottom: 1px solid var(--t-line); text-decoration: none; color: inherit; min-height: 48px; }
  .adm-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: var(--w-muted); }
  .adm-dot.adm-live { background: var(--w-glow); }
  .adm-tx { flex: 1; min-width: 0; }
  .adm-tx b { display: block; font-size: 16px; color: var(--w-paper); }
  .adm-tx span { display: block; font-size: 14px; color: var(--w-sand); margin-top: 2px; }
  .adm-chev { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--w-muted); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .adm-row:hover { background: var(--w-ink-2); }
  .adm-row:focus-visible { outline: 2.5px solid var(--w-ember); outline-offset: -2px; }
</style>
