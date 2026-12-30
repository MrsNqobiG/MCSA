<!-- N62 (L432, F234): the admin's first page. What waits for him comes first, then every tool in its place. A tool stands in one place only: at the top while something waits there, otherwise in its group. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  type Key = keyof typeof data.waiting;
  interface Tool { href: string; title: string; what: string; waits?: [Key, (n: number) => string][] }
  const are = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const groups: { id: string; name: string; tools: Tool[] }[] = [
    { id: 'safety', name: 'Safety and trust', tools: [
      { href: '/admin/incidents', title: 'When something goes wrong', what: 'Write down what happened, who leads, and what stops it now.', waits: [['incidents', (n) => `${n} open.`]] },
      { href: '/admin/decrypt', title: 'Decryption monitor', what: 'Who opened scrambled words, and how often.', waits: [['holds', (n) => `${are(n, 'staff member is', 'staff members are')} stopped from reading until you look.`]] },
      { href: '/admin/break-glass', title: 'Opened when normally closed', what: 'Times staff opened something in an emergency.', waits: [['breakGlass', (n) => `${n} to look at.`], ['breakGlassLate', () => 'One has waited too long.']] },
      { href: '/moderate/bans', title: 'Bans', what: 'Who is banned, and why.', waits: [['bans', (n) => `${n} waiting for an admin.`]] },
      { href: '/admin/health', title: 'System health', what: "What the app's own checks found, and the help card on men's phones." },
      { href: '/admin/clinical', title: 'What a clinician must sign', what: 'Every rule and set of words, signed or not.' },
      { href: '/admin/chain', title: 'Audit chain', what: 'Check that nobody changed the log.' },
      { href: '/admin/security', title: 'Security console', what: 'Fixed rules act, AI only flags. Help is never touched, even in a lockdown.' }
    ] },
    { id: 'staff', name: 'Staff and professionals', tools: [
      { href: '/admin/approvals', title: 'Things that need two admins', what: 'Ask for one, or look back at the answers.', waits: [['approvals', (n) => `${n} waiting for a yes or a no.`]] },
      { href: '/verify', title: 'Experts waiting for a check', what: 'A person checks every professional.', waits: [['checks', (n) => `${are(n, 'file is', 'files are')} waiting for a person.`]] },
      { href: '/admin/access', title: 'Who has access', what: 'Every staff role, when it was last used, and registrations.', waits: [['looks', (n) => `${are(n, 'person asks', 'people ask')} for a second look at a role that was taken away.`], ['rechecks', (n) => `${are(n, 'registration', 'registrations')} to look up again.`]] },
      { href: '/admin/rota', title: 'Who is on duty', what: 'Plan the shifts, and see the hours nobody covers.', waits: [['rota', (n) => `${are(n, 'shift', 'shifts')} somebody can't do.`], ['swaps', (n) => `${are(n, 'swap', 'swaps')} two people agreed on.`]] },
      { href: '/admin/power-cuts', title: 'Power cuts', what: 'The cuts you heard of, and if enough people are on duty then.', waits: [['cuts', (n) => `${are(n, 'cut', 'cuts')} with too few people on duty.`]] },
      { href: '/admin/maintenance', title: 'Planned work on the app', what: 'Tell men before something stops, and when it is done.' },
      { href: '/admin/invite-codes', title: 'Invite codes', what: 'Make one-use codes for the first men.' },
      { href: '/admin/demos', title: 'Pages to try', what: 'Made-up pages that show what is planned.' },
      { href: '/admin/grootmen', title: 'Grootmen', what: 'Who walks with whom, breaks, and support talks.', waits: [['men', (n) => `${are(n, 'man is', 'men are')} waiting for a suggestion.`], ['resting', (n) => `${are(n, 'man has', 'men have')} a grootman on a break.`], ['grootLooks', (n) => `${are(n, 'grootman', 'grootmen')} asked for a second look.`]] },
      { href: '/admin/pilot', title: 'Who to ask about the pilot', what: 'Staff who said yes to being asked.' },
      { href: '/admin/log', title: 'The log', what: 'What staff and the system did, newest first. No names.' }
    ] },
    { id: 'men', name: 'For the men', tools: [
      { href: '/admin/sessions', title: 'Sessions', what: 'Requests that wait too long for a professional.', waits: [['sessions', (n) => `${n} waiting too long for a professional.`]] },
      { href: '/admin/rights', title: 'Data requests', what: 'Requests that reached us outside the app, the days left, and how far the deletions in the app are.', waits: [['rights', (n) => `${n} open.`], ['rightsLate', (n) => `${n} late.`], ['deletionsLate', (n) => `${n} ${n === 1 ? 'deletion' : 'deletions'} did not happen.`]] },
      { href: '/admin/contact', title: 'Messages to the team', what: 'What men wrote to us, and our answers.', waits: [['contact', (n) => `${n} waiting for an answer.`]] },
      { href: '/admin/fund', title: "Brother's fund", what: 'Requests, and the money in it.', waits: [['fund', (n) => `${n} waiting for an answer.`]] },
      { href: '/admin/goodbyes', title: 'What men said when they left', what: 'No names.', waits: [['goodbyes', (n) => `${n} to read.`]] },
      { href: '/admin/research', title: 'Research', what: 'Every question a researcher asked, and the rules for a result.' },
      { href: '/admin/studies', title: 'Studies', what: 'Each study with its ethics approval. A second admin opens it to men.', waits: [['studies', (n) => `${are(n, 'study is', 'studies are')} ready for a second admin.`]] },
      { href: '/admin/partners', title: 'Community partners', what: 'Links to join, the check of who somebody is, and the listings men see.', waits: [['partners', (n) => `${n} waiting for your check.`]] },
      { href: '/admin/content', title: 'What men can read', what: 'Every lesson, talk, event and listing, and where it stands.' },
      { href: '/admin/lessons', title: 'Lessons to publish', what: 'Lessons a professional said yes to, and the ones partners give us.', waits: [['lessons', (n) => `${n} waiting for you.`]] },
      { href: '/admin/talks', title: 'Live talks to plan', what: 'Talks professionals offer. You give each one a time and a link.', waits: [['talks', (n) => `${n} waiting for you.`]] },
      { href: '/admin/thanks', title: 'Thank a professional', what: 'A thank-you or an award from the team. Men never see it.' },
      { href: '/admin/events', title: 'Events', what: 'Post an event, call one off, and see how many are coming.', waits: [['events', (n) => `${are(n, 'event', 'events')} with no partner on the list to run ${n === 1 ? 'it' : 'them'}.`]] },
      { href: '/admin/awards', title: 'Course awards', what: 'Open or close the vote. Counts stay here.' },
      { href: '/admin/sponsors', title: 'Sponsors', what: 'Add a sponsor, give out codes, count sessions left.' }
    ] },
    { id: 'app', name: 'The app', tools: [
      { href: '/admin/settings', title: 'Numbers the app runs on', what: 'Limits and waiting times, what is still open, and how men earn Man Power.' },
      { href: '/admin/releases', title: 'Data releases', what: 'Every number that leaves the team, and who agreed to it.', waits: [['releases', (n) => `${n} waiting for a second admin.`]] },
      { href: '/admin/transparency', title: 'Transparency report', what: 'How often staff stepped in, one quarter at a time. Totals only.' },
      { href: '/admin/demo', title: 'Demo and hallway test', what: 'Made-up accounts, the paths to show, and what must be signed before real men.' },
      { href: '/moderate', title: 'Moderator desk', what: 'Reports, rally requests and Fireside requests.', waits: [['alone', (n) => `${are(n, 'Fireside or crew has', 'Firesides and crews have')} no moderator.`]] },
      { href: '/review', title: 'Distress queue', what: 'Posts a person must look at. Kept apart from reports. You give a reason to open it.' }
    ] },
    { id: 'you', name: 'You', tools: [
      { href: '/staff/shift', title: 'Your shift', what: 'Start and end a shift, what is waiting, and notes from earlier shifts.' },
      { href: '/staff/rota', title: 'Your planned shifts', what: 'Say if you can do them.' },
      { href: '/staff/record', title: 'My record', what: 'What is written down about your own work.' },
      { href: '/expert/alerts', title: 'Phone alerts', what: 'Your own phones, and who on call has none set up.' },
      { href: '/', title: 'Back to the app', what: 'The rooms, as members see them.' }
    ] }
  ];
  const n = (t: Tool) => (t.waits ?? []).map(([k, say]) => ({ n: data.waiting[k], say }));
  const isWaiting = (t: Tool) => n(t).some((w) => w.n !== 0);
  const says = (t: Tool) => { const w = n(t), known = w.flatMap((x) => (x.n ? [x.say(x.n)] : [])); return [...known, ...(w.some((x) => x.n === null) ? ["We can't count this right now. Open it to look."] : [])].join(' '); };
  const waiting = $derived(groups.flatMap((g) => g.tools).filter(isWaiting));
</script>

<svelte:head><title>Admin · Men's Conference SA</title></svelte:head>

<HelpLink />

{#snippet row(href: string, title: string, what: string)}
  <li><a class="adm-row" {href} data-sveltekit-reload>
    <span class="adm-tx"><b>{title}</b> <span>{what}</span></span>
    <svg class="adm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
  </a></li>
{/snippet}

<div class="phone page">
<main class="adm" data-screen-code="N62">
  <p class="adm-eyebrow">Admin</p>
  <h1 class="adm-h1">The house tonight</h1>
  <p class="adm-lede">Everything here is counts and states, never a man's words.</p>
  <ul class="adm-rows">{@render row('/staff/status', 'How MCSA is doing', data.status.text)}</ul>

  <section aria-labelledby="adm-waiting" data-waiting={waiting.length}>
    <h2 id="adm-waiting" class="adm-lab">Waiting for you</h2>
    {#if waiting.length}<ul class="adm-rows">{#each waiting as t (t.href)}{@render row(t.href, t.title, says(t))}{/each}</ul>
    {:else}<p class="adm-lede">Nothing is waiting.</p>{/if}
  </section>

  {#each groups as g (g.id)}
    <section aria-labelledby="adm-{g.id}">
      <h2 id="adm-{g.id}" class="adm-lab">{g.name}</h2>
      <ul class="adm-rows">{#each g.tools.filter((t) => !isWaiting(t)) as t (t.href)}{@render row(t.href, t.title, t.what)}{/each}</ul>
    </section>
  {/each}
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
  .adm-tx { flex: 1; min-width: 0; }
  .adm-tx b { display: block; font-size: 16px; color: var(--w-paper); }
  .adm-tx span { display: block; font-size: 14px; color: var(--w-sand); margin-top: 2px; }
  .adm-chev { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--w-muted); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .adm-row:hover { background: var(--w-ink-2); }
  .adm-row:focus-visible { outline: 2.5px solid var(--w-ember); outline-offset: -2px; }
</style>
