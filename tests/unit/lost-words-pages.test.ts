import { describe, it, expect, vi } from 'vitest';
import { render } from 'svelte/server';
import Care from '../../src/routes/care/Body.svelte';
import ExpertCare from '../../src/routes/expert/care/[id]/Body.svelte';
import Alerts from '../../src/routes/expert/alerts/Body.svelte';
import Asks from '../../src/routes/cosign/+page.svelte';
import Ask from '../../src/routes/cosign/[id]/+page.svelte';
import HisGoals from '../../src/routes/grootman/[id]/+page.svelte';
import HisGoal from '../../src/routes/grootman/[id]/cosign/[shareId]/+page.svelte';
import Contact from '../../src/routes/admin/contact/+page.svelte';
import Fund from '../../src/routes/admin/fund/+page.svelte';
import MyFund from '../../src/routes/better-man/brothers-fund/+page.svelte';
import Enrol from '../../src/routes/mfa/enrol/+page.svelte';
import Queue from '../../src/routes/expert/+page.svelte';
import Verify from '../../src/routes/verify/+page.svelte';
import SignIn from '../../src/routes/signin/+page.svelte';

const at_ = vi.hoisted(() => ({ page: { url: new URL('https://mcsa.test/x'), params: { id: 'm' } as Record<string, string>, form: null, data: {} } }));
vi.mock('$app/state', () => at_);

/** L942: what a page says when stored words do not open. The numbers come first for him; the professional is told not to wait. */
const at = new Date('2026-12-20T08:00:00Z'), page = (c: unknown, props: object) => render(c as never, { props: props as never }).body;
const msg = (lost: boolean) => ({ role: 'member', at, text: lost ? 'LOST-MARK' : 'SYNTH words', lost });
const alertsIn = (html: string) => [...html.matchAll(/<p[^>]*role="alert"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);

describe('words that do not open, on the page', () => {
  const his = (lost: boolean) => page(Care, { data: { signedIn: true, down: false, canWrite: true, ref: 'r', thread: { id: 't', at, closed: false }, messages: [msg(false), msg(lost)], others: [] }, form: null });
  it('his messages: he is told to use a number above, and the numbers are above it', () => {
    const html = his(true), [says, ...more] = alertsIn(html);
    expect([says, more]).toEqual([expect.stringContaining('could not be opened. Please use a number above now.'), []]);
    expect(html.indexOf('href="tel:')).toBeGreaterThan(-1);
    expect(html.indexOf('href="tel:')).toBeLessThan(html.indexOf('could not be opened'));
    expect(html).toContain('SYNTH words');
    expect(alertsIn(his(false))).toEqual([]);
  });
  it('his messages on a server that can keep none: said once, with the numbers; nothing invites him to try; what he typed comes back', () => {
    const show = (canWrite: boolean, form: object | null = null, closed = false, messages: object[] = []) => page(Care, { data: { signedIn: true, down: false, canWrite, ref: 'new', thread: { id: 't', at, closed }, messages, others: [] }, form });
    const CANT = "Messages can't be sent now. The fault is on our side. Please use a number above now.";
    expect(alertsIn(show(false))).toEqual([CANT]); expect(alertsIn(show(true))).toEqual([]);
    for (const [closed, line] of [[false, 'You can write first'], [true, 'To start again, write a message']] as const) expect([show(true, null, closed).includes(line), show(false, null, closed).includes(line)]).toEqual([true, false]);
    expect([show(true), show(false)].map((h) => [h.includes('?/send'), h.includes('Check for a reply'), h.includes('Stop messages')])).toEqual([[true, true, true], [false, true, true]]);
    const back = show(false, { text: 'SYNTH typed', message: '' }); expect(alertsIn(back)).toEqual(['Not sent. ' + CANT]); expect(back).toContain('<p class="msg">SYNTH typed</p>');
    const again = show(true, { text: 'SYNTH typed', ref: 'first', message: 'x' }); expect(again).toContain('name="ref" value="first"'); expect(again).toMatch(/<textarea[^>]*>SYNTH typed/); expect(show(true)).toContain('name="ref" value="new"');
  });
  it('the professional\'s reply could not be confirmed: the same number goes again, so the man gets it once; the line has the focus', () => {
    const show = (form: object) => page(ExpertCare, { data: { ref: 'new', canWrite: true }, form: { why: 'x', mine: true, ...form } });
    const again = show({ text: 'SYNTH typed', ref: 'first', message: 'x' });
    expect(again).toContain('name="ref" value="first"'); expect(again).toMatch(/<textarea[^>]*>SYNTH typed/); expect(again).toMatch(/role="alert" tabindex="-1" autofocus[^>]*>x/);
    expect(show({ message: 'x' })).toContain('name="ref" value="new"');
  });
  it('what an answer to his tap says stands where the jump lands: the messages were stopped, there is a reply, or there is none', () => {
    const said = (closed: boolean, looked: string) => { const h = page(Care, { data: { signedIn: true, down: false, canWrite: true, ref: 'r', looked, thread: { id: 't', at, closed }, messages: [msg(false), { ...msg(false), role: 'expert' }], others: [] }, form: null }); for (const to of ['?/send', '?/look', ...(closed ? [] : ['?/close'])]) expect(h, to).toMatch(new RegExp(`action="\\${to}&(amp;)?t=t&(amp;)?seen=1#messages"`)); return h.split('id="messages"')[1].split('</div>')[0]; };
    expect(said(true, '')).toContain('You stopped these messages.'); expect(said(false, 'none')).toContain('No new reply yet. If you need someone now, please use a number above.'); expect(said(false, 'new')).toContain('There is a reply below that was not on this page before you pressed the button.');
    expect(said(false, '')).not.toMatch(/reply|stopped/); expect(said(true, 'new'), 'a reply that came before he stopped them').toMatch(/You stopped these messages\.[\s\S]*There is a reply below/);
  });
  it('L942: what he is writing is never thrown away: Send, Check for a reply and Stop stand in one form with his words, Send first', () => {
    const show = (looked: string, form: object | null, canWrite = true) => page(Care, { data: { signedIn: true, down: false, canWrite, ref: 'new', looked, thread: { id: 't', at, closed: false }, messages: [], others: [] }, form });
    const box = show('', null).split('class="fields">')[1].split('</form>')[0]; expect([...box.matchAll(/<button([^>]*)>([^<]+)</g)].map((x) => [x[2], x[1].includes('formnovalidate')]), 'Send is the one a browser takes by itself').toEqual([['Send', false], ['Check for a reply', true], ['Stop messages', true]]); expect(box).toContain('<textarea');
    const back = show('none', { looked: true, text: 'SYNTH half', ref: 'first', id: 't' }); expect(back).toMatch(/<textarea[^>]*>SYNTH half/); expect(back).toContain('name="ref" value="first"'); expect(back).toContain('No new reply yet.');
    expect(show('none', { done: 'Sent.' }), 'after Send, "no reply yet" is not said').not.toContain('No new reply yet.');
    const none = show('none', null, false); expect(none).not.toContain('<textarea'); expect(none).toMatch(/<form method="GET" action="\/care#messages">/); expect(none).toContain('name="look"'); expect(none).toMatch(/action="\?\/close&(amp;)?t=t/);
    const out = page(Care, { data: { signedIn: false, down: false, canWrite: true, ref: 'new', thread: null, messages: [], others: [], looked: '' }, form: { looked: true, text: 'SYNTH half', ref: 'first', id: 't' } }); expect(out, 'signed out meanwhile: his words are shown').toContain('<p class="msg">SYNTH half</p>');
  });
  it('the queue: whatever a press was answered with has the one place a screen reader lands on; words he opened have their own', () => {
    const queue = (form: object) => page(Queue, { data: { mine: [], returned: [], onCall: null, noAlerts: false, queue: { total: 0, tier1: 0, page: 1, pages: 1 }, tickets: [], bookings: [], mark: '' }, form });
    const said = (form: object) => queue(form).match(/<div id="queue-said"[^>]*tabindex="-1"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    for (const [form, says, role] of [[{ message: 'No' }, 'No', 'alert'], [{ booked: 'confirmed' }, 'Session confirmed.', 'status'], [{ progress: 'contact' }, 'first contact made', 'status'], [{ claimed: true }, 'The ticket is yours', 'status'], [{ claimed: false }, 'Another expert claimed', 'alert'], [{ claimed: false, gone: true }, 'not waiting for a claim', 'alert'], [{ oncall: true }, 'You are on call now.', 'status'], [{ oncall: false }, 'You are off call now.', 'status']] as const) { expect(said(form), JSON.stringify(form)).toContain(says); expect(said(form), JSON.stringify(form)).toContain(`role="${role}"`); }
    expect(queue({ viewed: 't', content: 'SYNTH words' })).toMatch(/id="queue-content" tabindex="-1"/);
    const once = queue({ viewed: 't', content: 'SYNTH words', message: 'SYNTH once' }); expect(once.match(/id="queue-content"[^>]*>([\s\S]*?)<\/div>/)?.[1], 'read once in a lockdown: said where the focus lands').toMatch(/SYNTH once[\s\S]*SYNTH words/); expect(once).not.toContain('id="queue-said"'); expect(once.split('SYNTH once')).toHaveLength(2);
  });
  it('a registration number that was asked for is where the page lands, and says whose it is', () => {
    const item = { accountId: 'a', handle: 'dr_synth', status: 'pending', submittedAt: at, profession: 'P', years: '1', languages: [], hasRegistration: true, documents: [] };
    expect(page(Verify, { data: { needsWhy: false, why: 'w', items: [item] }, form: { revealed: { accountId: 'a', registration: 'SYNTH-1' } } })).toMatch(/<p[^>]*id="verify-said"[^>]*tabindex="-1"[^>]*>Registration number given by dr_synth: <span[^>]*>SYNTH-1/);
  });
  it('his thread can not be shown at all: what he wrote is still there, and goes again to the same thread under the same number', () => {
    const show = (canWrite: boolean, form: object | null) => page(Care, { data: { signedIn: true, down: true, canWrite, ref: 'new', thread: null, messages: [], others: [] }, form }), typed = { id: 't9', ref: 'first', text: 'SYNTH typed', message: 'x' };
    const html = show(true, typed); expect(html).toMatch(/<textarea[^>]*>SYNTH typed/); for (const part of ['?/send&amp;t=t9', 'name="id" value="t9"', 'name="ref" value="first"']) expect(html).toContain(part);
    expect(show(true, null)).not.toContain('<textarea'); expect(show(false, typed)).not.toContain('<textarea'); expect(show(false, typed)).toContain('<p class="msg">SYNTH typed</p>');
  });
  it('the professional on a server that can keep nothing: no box, said once, and what he typed comes back; he can still read', () => {
    const show = (form: object | null) => page(ExpertCare, { data: { ref: 'r', canWrite: false }, form }), CANT = "You can't write to him now. The fault is on our side. Tell an admin, and do not wait for it.";
    expect(alertsIn(show(null))).toEqual([CANT]); const back = show({ why: 'x', text: 'SYNTH typed', mine: true, message: '' });
    expect(alertsIn(back)).toEqual(['Not sent. ' + CANT]); expect(back).toContain('<p class="msg">SYNTH typed</p>'); expect(back).not.toMatch(/<textarea|We cannot say|try again/); expect(back).toContain('?/read');
  });
  it('one line has the focus, whatever came together, and "Sent." is the first thing it says', () => {
    const focus = (form: object, canWrite = true) => [...page(ExpertCare, { data: { ref: 'r', canWrite }, form: { why: 'x', mine: true, ...form } }).matchAll(/<p[^>]* autofocus[^>]*>([\s\S]*?)<\/p>/g)].map((x) => x[1].replace(/<!--.*?-->/g, '').slice(0, 28)), lost = [msg(true)], fine = [msg(false)];
    for (const [form, says] of [[{ done: 'Sent.', messages: fine }, /^Sent\. ?$/], [{ done: 'Sent.', messages: lost }, /^Sent\. Some words here/], [{ done: 'Sent.', message: 'You cannot read' }, /^Sent\. You cannot read/], [{ messages: lost }, /^Some words here/], [{ message: 'Held', messages: lost }, /^Held/]] as const) { const at = focus(form); expect(at.length, JSON.stringify(form)).toBe(1); expect(at[0]).toMatch(says); }
    expect(focus({ text: 'x', message: '' }, false)).toEqual([expect.stringMatching(/^Not sent\. You can't write/)]); expect(focus({ text: 'x', message: 'Not sent: over 2000' }, false)).toEqual([expect.stringMatching(/^Not sent: over/)]);
  });
  it('the professional: told it may be urgent, not to wait, and he can still write', () => {
    const theirs = (lost: boolean) => page(ExpertCare, { data: { ref: 'r', canWrite: true }, form: { why: 'x', mine: true, messages: [msg(lost)] } });
    expect(alertsIn(theirs(true))).toEqual([expect.stringContaining('They may be urgent: do not wait for them.')]);
    expect(theirs(true)).toContain('Write to him');
    expect(alertsIn(theirs(false))).toEqual([]);
  });
  it('a staff phone whose address is lost: he is told no alert can reach it, and is offered no test', () => {
    const phone = (lost: boolean, gone = false) => ({ id: 'd', label: 'Android', added: at.toISOString(), sent: null, accepted: false, shown: false, opened: false, gone, lost });
    const alerts = (devices: object[], canKeep = true, sms: object | null = null) => page(Alerts, { data: { key: 'k', canKeep, devices, sms }, form: null });
    const html = alerts([phone(true)]);
    for (const line of ['No phone of yours can be told.', 'You will not be told when someone is waiting.', 'No alert can go to this phone now. The fault is on our side.']) expect(html).toContain(line);
    expect(html).not.toContain('Send a test');
    expect(html).toContain('Remove');
    expect(alerts([phone(true), { ...phone(false), id: 'e' }])).not.toContain('can be told');
    expect(alerts([phone(true, true)])).toContain('No phone of yours is set up.');
    const noKey = alerts([phone(true)], false, { phone: 'lost' }), withKey = alerts([phone(true)], true, { phone: 'lost' });
    expect(['action="?/add"', '>Save<', 'add it again from that phone', 'Type it again.'].map((l) => [withKey.includes(l), noKey.includes(l)]), 'a server with no key: nothing is asked for that it can not keep').toEqual(Array(4).fill([true, false]));
    for (const [phone, away] of [['none', false], ['lost', true]] as const) {
      const html = alerts([], false, { phone });
      expect([/type="tel"/.test(html), html.includes('No number can be saved now.'), html.includes('Remove my number')], phone).toEqual([false, true, away]);
    }
    expect(noKey).toContain('No phone can be added now.'); expect(noKey).toContain('Do not add it again yet');
  });
});

describe('L942: after a form the page loads anew, and what it says must have the focus, or a screen reader does not say it', () => {
  const care = (form: object | null, data = {}) => page(Care, { data: { signedIn: true, down: false, canWrite: true, ref: 'r', thread: { id: 't', at, closed: false }, messages: [], others: [], ...data }, form });
  it('his messages: every line he must hear is inside the one place the forms jump to', () => {
    const inside = (h: string) => h.split('<div id="messages" class="said')[1].split('</div>')[0];
    for (const [html, says] of [[care({ message: 'SYNTH' }), 'SYNTH'], [care({ done: 'SYNTH' }), 'SYNTH'], [care(null, { down: true }), 'could not be loaded'], [care({ text: 'x', message: '' }, { canWrite: false }), 'Not sent. Messages can'], [care(null, { messages: [msg(true)] }), 'could not be opened']] as const) {
      expect(html.match(/id="messages"/g)).toHaveLength(1); expect(html).toMatch(/id="messages" class="said[^"]*" tabindex="-1"/); expect(inside(html), says).toContain(says); expect(alertsIn(html).length).toBe(alertsIn(inside(html)).length);
    }
    for (const a of care(null).match(/<form method="POST"[^>]*>/g)!) expect(a).toContain('#messages');
  });
  it('the staff alerts page: one line has it', () => {
    const show = (form: object | null) => page(Alerts, { data: { key: 'k', canKeep: true, devices: [], sms: null }, form }).match(/<p[^>]* autofocus[^>]*>[\s\S]*?<\/p>/g) ?? [];
    for (const form of [{ message: 'SYNTH' }, { done: 'SYNTH' }, { message: 'SYNTH', done: 'x' }]) { const got = show(form); expect(got).toHaveLength(1); expect(got[0]).toContain('SYNTH'); } expect(show(null)).toEqual([]);
  });
  it('a grootman\'s page and the second-factor page: the line can take it; with no key the set-up says that the code was not taken', () => {
    expect(page(HisGoals, { data: { handle: 'synthetic', shares: [] }, form: { message: 'SYNTH' } })).toMatch(/id="gm-said"[^>]*tabindex="-1"[^>]*>SYNTH/);
    const show = (noKey: boolean, form: object | null) => page(Enrol, { data: { enrolled: false, noKey, uri: 'u', secret: 's' }, form });
    expect(show(true, { message: '' })).toMatch(/id="enrol-said" role="alert" tabindex="-1">Not set up\. An authenticator app/); expect(show(true, null)).not.toContain('Not set up. '); expect(show(false, { message: 'SYNTH' })).toMatch(/id="enrol-said" role="alert" tabindex="-1">SYNTH/);
  });
});

describe('words that do not open, on the pages where another man or the staff answer', () => {
  const FAULT = 'The fault is on our side.', cannot = "could not be opened, so you can't answer them now";
  it('Plans to back: a copy with no readable title carries the day it was shared, also for a screen reader', () => {
    const mine = (since: string | null, by: string | null = null) => page(Asks, { data: { failed: false, asks: [], mine: [{ shareId: 's', title: 'A Plan', by, since }] }, form: null });
    expect(mine('20 Dec, 10:00', 'brother')).toContain('aria-label="Take it back: A Plan, shared 20 Dec, 10:00 with brother"');
    expect(mine('20 Dec, 10:00')).toContain('Shared 20 Dec, 10:00');
    expect(mine('20 Dec, 10:00')).toContain('aria-label="Take it back: A Plan, shared 20 Dec, 10:00"');
    expect(mine(null)).toContain('aria-label="Take it back: A Plan"');
    expect(mine(null)).not.toContain('Shared');
  });
  it('Plans to back: two requests from one brother whose titles are lost are told apart by their day', () => {
    const list = page(Asks, { data: { failed: false, asks: [{ id: 'a', handle: 'synthetic', title: 'LOST', answer: null, since: '20 Dec, 10:00' }, { id: 'b', handle: 'synthetic', title: 'A Plan', answer: null, since: null }], mine: [] }, form: null });
    expect(list).toContain('synthetic · Asked 20 Dec, 10:00 · Waiting for you'); expect(list).toContain('synthetic · Waiting for you');
  });
  it('a brother: he can pass, never back or change words nobody can read', () => {
    const ask = (over: object, form: object | null = null) => page(Ask, { data: { ask: { id: 'a', handle: 'synthetic', title: 'T', step: 'S', days: 1, answer: null, tweak: null, tweakLost: false, lost: false, ...over } }, form });
    const back = { bad: true, line: 'SYNTH typed', message: 'x' };
    expect([ask({ lost: true }, back).includes('Not sent. Your line was: SYNTH typed'), ask({}, back).includes('value="SYNTH typed"'), ask({ lost: true }).includes('Not sent.')], 'with our script off, the line he typed is never lost').toEqual([true, true, false]);
    const lost = ask({ lost: true });
    expect(lost).toContain("so you can't co-sign or suggest anything now. The fault is on our side. You can still pass."); expect(lost).not.toContain("can't answer");
    expect(ask({ lost: true, answer: 'tweak' })).toContain(cannot);
    expect(['?/cosign', '?/tweak', '?/pass'].map((a) => lost.includes(a))).toEqual([false, false, true]);
    expect(['?/cosign', '?/tweak', '?/pass'].map((a) => ask({}).includes(a))).toEqual([true, true, true]);
    expect(ask({ answer: 'tweak', tweakLost: true })).toContain(`What you suggested could not be opened. ${FAULT}`);
    expect(ask({ answer: 'tweak', tweak: 'SYNTH line' })).toContain('You suggested: SYNTH line');
  });
  const share = { shareId: 's', title: 'T', step: 'S', daysShowedUp: 1, cosignedAt: null, tweak: null, titleLost: false, stepLost: false, tweakLost: false };
  it.each([['his list', (o: object) => page(HisGoals, { data: { handle: 'synthetic', shares: [{ ...share, since: 'titleLost' in o ? '20 Dec' : null, ...o }] }, form: null })], ['one goal', (o: object) => page(HisGoal, { data: { handle: 'synthetic', since: 'titleLost' in o ? '20 Dec' : null, share: { ...share, ...o } }, form: null })]])('a grootman, %s: no answer to words he cannot read; his own lost line is said to be ours', (_w, show) => {
    for (const o of [{ titleLost: true }, { stepLost: true }]) {
      expect(show(o)).toContain(cannot);
      expect(['?/cosign', '?/tweak'].map((a) => show(o).includes(a))).toEqual([false, false]);
    }
    expect(['?/cosign', '?/tweak'].map((a) => show({}).includes(a))).toEqual([true, true]);
    const mine = show({ tweakLost: true });
    expect(mine).toContain(`What you suggested could not be opened. ${FAULT}`);
    expect(['?/cosign', '?/tweak'].map((a) => mine.includes(a)), 'he may co-sign; a second line would replace the lost one').toEqual([true, false]);
    expect(show({ tweak: 'SYNTH line' })).toContain('SYNTH line');
    expect([show({ titleLost: true }), show({})].map((h) => h.includes('Shared 20 Dec')), 'two lost goals are told apart by their day').toEqual([true, false]);
    expect(show({ cosignedAt: at.toISOString(), titleLost: true }), 'answered already').not.toContain(cannot);
  });
  it('notes to the team that do not open stand apart, and each man is told once', () => {
    const desk = (lost: object[], more = false, canTell = true) => page(Contact, { data: { notes: [], lost, more, canTell }, form: null }), n = { id: 'n', topic: 'app', from: 'synthetic', when: '20 Dec' };
    expect(desk([])).toContain('Nobody is waiting.'); expect(desk([])).not.toContain("Notes that can't be opened");
    const html = desk([{ ...n, told: false }]);
    expect(html).toContain('Nobody is waiting with words we can read, among the notes we looked at.');
    expect(html).toContain('aria-label="Tell him his words were lost: synthetic, sent 20 Dec"');
    expect([desk([{ ...n, told: false }], true), html].map((h) => h.includes('There are more. Tell some of these men'))).toEqual([true, false]);
    const full = desk([{ ...n, told: false }], true, false); expect([full.includes('There are more.'), full.includes('Tell some of these men'), full.includes('gone for good'), html.includes('gone for good')], 'with no key nothing on the page can tell him').toEqual([true, false, false, true]);
    for (const bad of [true, false]) expect(page(Contact, { data: { notes: [], lost: [], more: false, canTell: true }, form: { bad, message: 'SYNTH' } })).toContain(`id="desk-said" role="${bad ? 'alert' : 'status'}" tabindex="-1"`);
    const told = desk([{ ...n, told: true }]);
    expect(told).toContain('He has been told.'); expect(told).not.toContain('?/tell');
    const noKey = desk([{ ...n, told: false }], false, false);
    expect([noKey.includes('?/tell'), noKey.includes('This server has no field key')], 'with no key every note looks lost').toEqual([false, true]);
  });
  it('a request to the fund that nobody can read can be refused, never paid', () => {
    const desk = (o: object) => page(Fund, { data: { canAnswer: true, balance: 0, ref: 'r', entries: [], requests: [{ id: 'q', from: 'synthetic', named: null, what: 'ticket', at: at.toISOString(), note: null, lost: false, ...o }] }, form: null });
    const pays = (h: string) => [h.includes('value="funded"'), h.includes('value="declined"')], cost = (h: string) => /id="r-[^"]*" name="rand"/.test(h);
    expect(pays(desk({ note: 'SYNTH' }))).toEqual([true, true]);
    expect(pays(desk({ lost: true }))).toEqual([false, true]);
    expect([cost(desk({ note: 'SYNTH' })), cost(desk({ lost: true }))], 'no field for a yes: Enter in it would send the no').toEqual([true, false]);
    expect(desk({ lost: true })).toContain('nobody can read what he wrote');
    expect(pays(desk({ lost: true, named: 'other' })), 'a no would reach nobody').toEqual([false, false]);
    expect(desk({ lost: true, named: 'other' })).toContain('only the man who asked can take this back');
  });
  it('sign in again: said only when the second step sent him here', () => {
    const show = (q: string) => { at_.page.url = new URL('https://mcsa.test/signin' + q); return page(SignIn, { data: {}, form: null }); };
    expect([show('?again'), show('')].map((h) => alertsIn(h).length)).toEqual([1, 0]);
    expect(show('?again')).toMatch(/id="signin-said" role="alert" tabindex="-1"/);
    const failed = page(SignIn, { data: {}, form: { message: 'SYNTH' } });
    expect([alertsIn(failed), failed.includes('/recover')], 'and the way in by a recovery code is on the page').toEqual([['SYNTH'], true]);
  });
  it('the fund, his page: words we lost are said, with the way out', () => {
    const show = (lost: boolean, hasMoney = false, canWrite = true) => page(MyFund, { data: { state: 'ok', asks: [{ id: 'a', what: 'course', outcome: null, answer: null, open: true, lost }], named: [{ id: 'b', what: 'course', brother: 'synthetic', open: true, lost }], hasMoney, canWrite, brothers: ['synthetic'] }, form: null });
    expect([show(true), show(false)].map((h) => h.split("can't open what you wrote").length - 1)).toEqual([2, 0]);
    expect([[true, true], [true, false], [false, true], [false, false]].map(([m, k]) => { const h = show(true, m, k); return [h.includes('take it back and ask again'), h.includes('leave it here if you can')]; }), 'sent to ask again only where he can').toEqual([[true, false], [false, true], [false, true], [false, true]]);
  });
  it('the fund, the desk: a man is asked to ask again only while there is money to ask for', () => {
    const desk = (balance: number) => page(Fund, { data: { canAnswer: true, balance, ref: 'r', entries: [], requests: [{ id: 'q', from: 'synthetic', named: null, what: 'ticket', at: at.toISOString(), note: null, lost: true }] }, form: null });
    expect([desk(1), desk(0)].map((h) => [h.includes('and ask him to ask again.'), h.includes('and say that he can ask again once there is money in the fund.')])).toEqual([[true, false], [false, true]]);
  });
  it('the fund, his page: nothing on it says otherwise than the line beside his lost request; and with no key nobody is invited to write what can not be stored', () => {
    const show = (o: object, form: object | null = null) => page(MyFund, { data: { state: 'ok', asks: [], named: [], hasMoney: true, canWrite: true, brothers: ['synthetic'], ...o }, form }), ask = (lost: boolean, forGood = false) => [{ id: 'a', what: 'course', outcome: null, answer: null, open: true, lost, forGood }];
    for (const forGood of [true, false]) for (const canWrite of [true, false]) { const h = show({ asks: ask(true, forGood), canWrite }); expect(h).not.toContain('You can ask again after they answer'); expect(h).not.toContain('Ask for yourself'); }
    expect(show({ asks: ask(false) })).toContain('You can ask again after they answer'); expect(show({})).toContain('Ask privately'); expect(show({})).toContain('Nominate privately');
    const shut = show({ canWrite: false }, { bad: true, message: 'SYNTH-SAID', note: 'SYNTH-HIS', forBrother: false }); for (const gone of ['Ask privately', 'Nominate privately', '<textarea']) expect(shut, gone).not.toContain(gone); for (const said of ['Nobody can ask the fund now. The fault is on our side.', 'What you wrote:', 'SYNTH-HIS']) expect(shut, said).toContain(said);
  });
  it('the fund, his page: words that no form holds after "Not sent" are shown once, never dropped, and nobody is told that he can still send them', () => {
    const own = (lost: boolean, note = 'x') => [{ id: 'a', what: 'course', outcome: null, answer: null, open: true, lost, forGood: false, note }], HIS = 'SYNTH I want to die', n = (h: string, w: string) => h.split(w).length - 1;
    const show = (o: object, forBrother: boolean) => page(MyFund, { data: { state: 'ok', asks: [], named: [], hasMoney: true, canWrite: true, brothers: ['synthetic'], ...o }, form: { bad: true, message: 'SYNTH-SAID', note: HIS, forBrother } });
    for (const [o, brother] of [[{ canWrite: false }, false], [{ canWrite: false }, true], [{ canWrite: false, asks: own(true) }, true], [{ canWrite: false, asks: own(false) }, true], [{ hasMoney: false }, false], [{ hasMoney: false }, true], [{ asks: own(false) }, false], [{ brothers: [] }, true]] as const) {
      const h = show(o, brother), at = JSON.stringify([o, brother]); expect([n(h, HIS), n(h, 'What you wrote:'), n(h, 'You can still'), n(h, 'Those words sound heavy. A real person is one tap away.')], at).toEqual([1, 1, 0, 1]);
      expect(n(h, 'Nobody can ask the fund now.'), at).toBe('canWrite' in o ? 1 : 0); if ('canWrite' in o) expect(h, at).not.toContain('You can ask again after they answer');
    }
    for (const brother of [false, true]) { const h = show({}, brother); expect([n(h, HIS), n(h, 'What you wrote:'), n(h, 'You can still send them')]).toEqual([1, 0, 1]); }
    expect(show({ canWrite: false, asks: own(false) }, true)).toContain('Your request is with staff.');
  });
  it('the fund, the desk with no key: it says so, and offers only the answer that can be saved', () => {
    const desk = (o: object, canAnswer = false) => page(Fund, { data: { canAnswer, balance: 5, ref: 'r', entries: [], requests: [{ id: 'q', from: 'synthetic', named: null, what: 'ticket', at: at.toISOString(), note: null, lost: false, ...o }] }, form: null });
    const can = (h: string) => [h.includes('value="funded"'), h.includes('value="declined"'), h.includes('<textarea'), h.includes('tell him so with "Not this time"'), h.includes('This server has no field key, so no answer with words can be saved now. The only answer it can save is a no to a request that names a man and has no note.')];
    expect([can(desk({})), can(desk({ lost: true })), can(desk({ named: 'other' })), can(desk({ named: 'other', lost: true }))]).toEqual([[false, false, false, false, true], [false, false, false, false, true], [false, true, false, false, true], [false, false, false, false, true]]);
    expect(can(desk({ lost: true }, true))).toEqual([false, true, true, true, false]);
  });
  it('the two desks: an answer that was typed is shown once when its box is gone, and only in its box while that is there', () => {
    const n = (h: string) => h.split('SYNTH-TYPED').length - 1, form = (id: string, answer = 'SYNTH-TYPED') => ({ bad: true, id, answer, message: 'x' });
    const fund = (canAnswer: boolean, o: object, f = form('q')) => page(Fund, { data: { canAnswer, balance: 5, ref: 'r', entries: [], requests: [{ id: 'q', from: 'synthetic', named: null, what: 'ticket', at: at.toISOString(), note: null, lost: false, ...o }] }, form: f });
    for (const [can, o] of [[false, {}], [false, { lost: true }], [false, { named: 'other' }], [true, { named: 'other', lost: true }]] as const) { const h = fund(can, o); expect([n(h), h.includes('What you wrote:')], JSON.stringify([can, o])).toEqual([1, true]); }
    expect([n(fund(true, {}, form('another'))), fund(true, {}).includes('What you wrote:'), n(fund(true, {})), fund(false, {}, form('q', ' ')).includes('What you wrote:')], 'taken back meanwhile; in its box; nothing typed').toEqual([1, false, 1, false]);
    const note = { id: 'n', topic: 'other', from: 'synthetic', when: 'now', words: 'w' }, contact = (o: object, f = form('n')) => page(Contact, { data: { notes: [], lost: [], more: false, canTell: true, ...o }, form: f });
    for (const h of [contact({ lost: [{ ...note, told: false }] }), contact({})]) expect([n(h), h.includes('What you wrote:')]).toEqual([1, true]);
    expect([contact({ notes: [note] }).includes('What you wrote:'), contact({}, form('n', '')).includes('What you wrote:')], 'the browser puts it in its box').toEqual([false, false]);
  });
  it('the fund, his page: lost for good is never "may open again"; a brother he can no longer name is not asked for again', () => {
    const lines = (forGood: boolean, hasMoney: boolean, brothers: string[]) => [...page(MyFund, { data: { state: 'ok', asks: [{ id: 'a', what: 'course', outcome: null, answer: null, open: true, lost: true, forGood }], named: [{ id: 'b', what: 'course', brother: 'synthetic', open: true, lost: true, forGood }], hasMoney, canWrite: true, brothers }, form: null }).matchAll(/<p class="answer[^"]*">([^<]+)</g)].map((x) => x[1]);
    const NOW = "We can't open what you wrote, so nobody can answer it now. The fault is ours. The words may open again", GONE = 'We lost what you wrote for good, so nobody can answer it. The fault is ours. ';
    const may = NOW + ". If you don't want to wait, you can take it back and ask again.", leave = NOW + ", so leave it here if you can. If you take it back, you can't send a new one now.", back = GONE + 'You can take it back and ask again.', only = GONE + "You can take it back, but you can't send a new one now.";
    expect(lines(false, true, ['synthetic'])).toEqual([may, may]); expect(lines(false, true, ['another'])).toEqual([may, leave]); expect(lines(false, false, ['synthetic'])).toEqual([leave, leave]);
    expect(lines(true, true, ['synthetic'])).toEqual([back, back]); expect(lines(true, true, [])).toEqual([back, only]); expect(lines(true, false, ['synthetic'])).toEqual([only, only]);
  });
  it('copies that did not open are never called one: how many is not known', async () => {
    const { copyLost } = await import('../../src/lib/plans.js');
    expect([copyLost('goal'), copyLost('Plan')].map((s) => /^At least one copy you shared.* (goal|Plan)\./.exec(s)?.[1])).toEqual(['goal', 'Plan']);
  });
});

