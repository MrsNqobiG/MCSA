#!/usr/bin/env node
/**
 * convert-mockup.mjs — turn the design mock-up INTO the app's UI, mechanically.
 *
 * The operator's direction (21 Sep): "the mock-up is exactly the UI I want". CLAUDE.md
 * [LOCKED] still forbids shipping the mock-up's runtime (React + Babel + the design-canvas
 * runtime, 5 MB). This converter satisfies both: it transpiles the mock-up's own markup
 * and carries its logic script across verbatim, so nothing is retyped and nothing of the
 * design tool ships.
 *
 *   template markup (inside the phone frame)  ->  src/lib/mockup/Phone.svelte
 *       <sc-if value="{{ e }}">      -> {#if e}
 *       <sc-for list="{{ e }}" as=n> -> {#each e as n}
 *       sc-camel-on-click="{{ h }}"  -> onclick={h}      (on-change -> oninput)
 *       sc-camel-view-box            -> viewBox           (any sc-camel-x-y -> xY)
 *       {{ a.b }}                    -> {v.a.b}           (loop variables stay bare)
 *       hint-* attributes            -> dropped (design-tool placeholders)
 *   logic <script type="text/x-dc">  ->  src/lib/mockup/logic.js   (verbatim + seams)
 *
 * Bindings in the mock-up are only `name` or `name.field` — there are no expressions in
 * the templates — which is what makes a mechanical conversion safe. The converter
 * hard-fails on anything outside that grammar rather than guessing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadPalette } from './palette.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'docs', 'MCSA_App_-_Offline.html');
const OUT = process.env.CONVERT_OUT || path.join(ROOT, 'src', 'lib', 'mockup'); // tests/unit/convert-mockup.test.ts writes elsewhere
const fail = (m) => { console.error(`CONVERT FAILED: ${m}`); process.exit(1); };

// ---------- load template ----------
const fileLines = fs.readFileSync(SRC, 'utf8').split(/\r?\n/);
const tIdx = fileLines.findIndex((l) => l.includes('<script type="__bundler/template">'));
if (tIdx < 0) fail('template script tag not found');
let template = JSON.parse(fileLines[tIdx + 1]);

// Assets written directly in the markup carry the bundler's UUIDs; the bundle ships the
// uuid -> path table. Resolve them to the same site-absolute paths the logic's R() uses.
const rIdx = fileLines.findIndex((l) => l.includes('<script type="__bundler/ext_resources">'));
if (rIdx < 0) fail('ext_resources table not found');
let uuidHits = 0;
for (const { id, uuid } of JSON.parse(fileLines[rIdx + 1])) {
  if (!/^avatars\//.test(id)) continue; // only first-party art; never the bundled JS libraries
  const before = template.length;
  template = template.split(uuid).join('/' + id);
  if (template.length !== before) uuidHits++;
}

// ---------- phone-frame markup ----------
const xs = template.indexOf('<x-import');
const xe = template.indexOf('>', xs);
const xc = template.lastIndexOf('</x-import>');
if (xs < 0 || xc < 0) fail('phone frame <x-import> not found');
let markup = template.slice(xe + 1, xc);

// COPY SEAMS — a few literal sentences become bindings so wire.js can vary them by context
// (e.g. the GBV routing card must not promise "Nobody was notified"). The ORIGINAL words are
// captured from the mock-up into copy-defaults.json and are the default, so by default the
// rendered text is identical to the design. Each seam must match exactly once.
const SEAMS = [
  { bind: 'routeBody', startsWith: 'Heavy day?' },
  // optional: when wire.js supplies an empty string the whole element is omitted, so a
  // dropped sentence leaves no empty gap (operator, 22 Sep: "drop the sentence")
  { bind: 'routeNote', startsWith: 'This stays on your phone.', optional: true },
  // SC5 (operator, 23 Sep): E2 may no longer promise deletion — the override lives in config/copy-overrides.v0.json
  { bind: 'e2Retention', startsWith: 'Three documents. Reviewed by hand' },
  // E3: the wall's status line follows the REAL verification status (wire.js)
  { bind: 'e3Status', startsWith: "We'll tell you within five days." },
  // L122 (honest copy; MP #12, MPr2-N, FR-supervised): lines that state what is not true or not decided. The design's
  // words stay the default in copy-defaults.json; the override lives in config/copy-overrides.v0.json.
  { bind: 'popiaLead', startsWith: 'Plain language, on purpose.' },
  { bind: 'popiaFooter', startsWith: "Responsible party: Men's Conference SA NPC." },
  { bind: 'moderatorTag', startsWith: 'Moderator · supervised weekly' },
  // L304 (operator, 10 Nov: the help card's lines "without hours"): A8's line under its heading claims hours and cost that
  // no person has confirmed by phone (§12.4). Optional, so an empty override drops it with no gap.
  { bind: 'helpSubline', startsWith: 'Free. 24 hours.', optional: true },
  // L428 (session C, operator walkthrough 11 Nov): A14 and A18 showed the design's sample identity to a signed-in man.
  // wire.js (build/screens L620) supplies his handle, "@<handle> · here since <Month YYYY>" and the room's real holder.
  // fallback: until wire.js supplies a value the design's words render (signed out, demo), so nothing changes there.
  { bind: 'profileName', startsWith: 'RiseTogether', screen: 'A14 Profile', fallback: true },
  { bind: 'profileMeta', startsWith: '@rise_bro · here since', screen: 'A14 Profile', fallback: true },
  { bind: 'roomHolderName', startsWith: 'James', screen: 'A18 Room settings', fallback: true }
];
// A seam may be scoped to one screen (by its data-screen-label) when the same words are drawn on several screens: it
// must then match exactly once INSIDE that screen's markup (and the screen label itself exactly once).
const labelRange = (label) => {
  const start = markup.indexOf(`data-screen-label="${label}"`);
  if (start < 0 || markup.indexOf(`data-screen-label="${label}"`, start + 1) >= 0) fail(`screen "${label}" must be drawn exactly once`);
  const next = markup.indexOf('data-screen-label="', start + 1);
  return [start, next < 0 ? markup.length : next];
};
const FALLBACKS = {}; // bind -> the design's value, rendered while wire.js supplies none (undefined)

// DROP SEAMS (L122, D-27) — whole controls the LOCKED rules forbid. Matched by their own visible label; the enclosing
// <button> is removed. Each must match exactly once.
for (const label of ['Add a photo (optional)']) {
  const at = markup.indexOf(label);
  if (at < 0 || markup.indexOf(label, at + 1) >= 0) fail(`drop seam "${label}" must match exactly once`);
  const open = markup.lastIndexOf('<button', at);
  const close = markup.indexOf('</button>', at);
  if (open < 0 || close < 0 || markup.slice(open, at).includes('</button>')) fail(`drop seam "${label}" is not inside one button`);
  markup = markup.slice(0, open) + markup.slice(close + '</button>'.length);
}
const copyDefaults = {};
for (const seam of SEAMS) {
  const [lo, hi] = seam.screen ? labelRange(seam.screen) : [0, markup.length];
  const at = markup.indexOf('>' + seam.startsWith, lo);
  const again = markup.indexOf('>' + seam.startsWith, at + 1);
  if (at < 0 || at >= hi || (again >= 0 && again < hi)) fail(`copy seam "${seam.bind}"${seam.screen ? ' on ' + seam.screen : ''} must match exactly once`);
  const end = markup.indexOf('<', at + 1);
  copyDefaults[seam.bind] = markup.slice(at + 1, end);
  // F72 (operator, 25 Dec 2026): the design's privacy email and page are on a domain that is not ours. The sentences that
  // name it are left out here, so they cannot show through (or reach a phone) if the override is ever missing.
  if (seam.bind === 'popiaFooter') {
    const kept = copyDefaults.popiaFooter.split(/(?<=\.)\s+/).filter((x) => !/mcsa\.org\.za/i.test(x));
    if (kept.length !== 2) fail('the consent footer changed: check which sentences name an address');
    copyDefaults.popiaFooter = kept.join(' ');
  }
  if (seam.fallback) FALLBACKS[seam.bind] = copyDefaults[seam.bind];
  if (seam.optional) {
    const open = markup.lastIndexOf('<', at); // the element whose only child is this text
    const tag = markup.slice(open + 1).match(/^[A-Za-z][\w-]*/)?.[0];
    const close = `</${tag}>`;
    if (!tag || markup.slice(end, end + close.length) !== close) fail(`optional seam "${seam.bind}" is not a text-only element`);
    markup = markup.slice(0, open) + `<sc-if value="{{ ${seam.bind} }}">` + markup.slice(open, at + 1) +
      `{{ ${seam.bind} }}` + close + '</sc-if>' + markup.slice(end + close.length);
  } else {
    markup = markup.slice(0, at + 1) + `{{ ${seam.bind} }}` + markup.slice(end);
  }
}

// L428 ATTRIBUTE SEAM (session C): A18's holder picture is the design's sample face. It becomes roomHolderAvatar: a
// picture path from wire.js (an /avatars/… path, e.g. stockAvatar(holder)), or '' to drop the picture (no one holds the
// room). undefined or null → the design's picture: wire.js must coerce "none" to '', never pass null through.
{
  const [lo, hi] = labelRange('A18 Room settings');
  const name = markup.indexOf('{{ roomHolderName }}', lo);
  if (name < 0 || name >= hi) fail('holder-avatar seam: roomHolderName not on A18');
  const img = markup.lastIndexOf('<img ', name);
  const imgEnd = markup.indexOf('>', img);
  const tag = markup.slice(img, imgEnd + 1);
  const m = tag.match(/^<img src="(\/avatars\/[a-z0-9_-]+\.png)"/);
  if (img < lo || !m || markup.slice(imgEnd, name).includes('<img ')) fail('holder-avatar seam: the picture beside the holder changed');
  FALLBACKS.roomHolderAvatar = m[1];
  copyDefaults.roomHolderAvatar = m[1];
  markup = markup.slice(0, img) + `<sc-if value="{{ roomHolderAvatar }}">` + tag.replace(m[1], '{{ roomHolderAvatar }}') + '</sc-if>' + markup.slice(imgEnd + 1);
}

// ACTION SEAMS — the design draws these as buttons but gives them no handler (they are
// static in the mock-up). The converter attaches a named handler; wire.js supplies it.
// Matched by the button's own label; each must match exactly once and be handler-free.
const ACTIONS = [
  { label: 'Download your data', handler: 'downloadData' },
  { label: 'Delete your data', handler: 'deleteData' },
  { label: 'Log out', handler: 'logOut' },
  // A18: the design's own button. Its label becomes a binding so it can read "Join this room"
  // for a man who is not a member (operator, 22 Sep: "add leave and join buttons for rooms").
  { label: 'Leave this room', handler: 'toggleRoomMembership', labelBind: 'roomMembershipLabel' },
  // M6: the design's own Report buttons on the member profile and the DM header (handler-free in the mock-up)
  { label: 'Report', screen: 'A15 Member profile', handler: 'reportMember' },
  { label: 'Report', screen: 'A20 DM conversation', handler: 'reportDm' },
  // M5.4: the design's handler-free Message button on the expert profile opens a real thread (expert-first DMs)
  { label: 'Message', screen: 'A23 Expert profile', handler: 'messageExpert' },
  // A7 (operator, 23 Sep): this one button keeps the design's route to the numbers AND, for a signed-in
  // man whose Crisis-features consent is on, raises a Tier-1 ticket to the on-call experts. The design's
  // handler (goHelp) is replaced by one that does both; wire.js supplies it. L12's data-free help path is
  // unchanged for everyone else.
  { label: "I'm not safe right now", screen: 'A7 Crisis routing', handler: 'crisisNotSafe', replaceHandler: 'goHelp' },
  // F82 (N23): "Text instead of calling" opens the page where he writes a message himself; before the app runs, /help as before
  { label: 'Text instead of calling', screen: 'A7 Crisis routing', handler: 'writeInstead', replaceHandler: 'goHelp' }
];
// A seam may be scoped to one screen (by its data-screen-label) when the same label is drawn on
// several screens — it must then match exactly once INSIDE that screen's markup.
const screenRange = (label) => {
  const start = markup.indexOf(`data-screen-label="${label}"`);
  if (start < 0) fail(`screen "${label}" not found`);
  const next = markup.indexOf('data-screen-label="', start + 1);
  return [start, next < 0 ? markup.length : next];
};
for (const a of ACTIONS) {
  const [lo, hi] = a.screen ? screenRange(a.screen) : [0, markup.length];
  const at = markup.indexOf('>' + a.label + '<', lo);
  if (at < 0 || at >= hi || (markup.indexOf('>' + a.label + '<', at + 1) >= 0 && markup.indexOf('>' + a.label + '<', at + 1) < hi)) fail(`action seam "${a.label}"${a.screen ? ' on ' + a.screen : ''} must match exactly once`);
  const btn = markup.lastIndexOf('<button', at);
  const btnEnd = markup.indexOf('>', btn);
  if (btn < 0 || markup.slice(btn, at).includes('</button>')) fail(`action seam "${a.label}" is not inside a <button>`);
  if (a.replaceHandler) {
    const tag = markup.slice(btn, btnEnd);
    const had = ` sc-camel-on-click="{{ ${a.replaceHandler} }}"`;
    if (!tag.includes(had)) fail(`action seam "${a.label}": expected the design's handler ${a.replaceHandler} to replace`);
    markup = markup.slice(0, btn) + tag.replace(had, '') + markup.slice(btnEnd);
  } else if (markup.slice(btn, btnEnd).includes('sc-camel-on-click')) fail(`action seam "${a.label}": the design already gives this button a handler`);
  if (a.labelBind) {
    copyDefaults[a.labelBind] = a.label; // the design's word stays the default
    markup = markup.slice(0, at + 1) + `{{ ${a.labelBind} }}` + markup.slice(at + 1 + a.label.length);
  }
  markup = markup.slice(0, btn + '<button'.length) + ` sc-camel-on-click="{{ ${a.handler} }}"` + markup.slice(btn + '<button'.length);
}

// A screen whose title is drawn inside a BUTTON (ARIA forbids a heading there) gets a visually hidden
// heading inserted at its top instead — nothing visible changes; a screen reader gets the title.
const H1_HIDDEN_BY_SCREEN = {
  'A10 Room': '{{ room.name }}' // the room name is the design's settings button
};
const H1_BY_SCREEN = {
  'A16 Search': 'Recent searches', // the search screen has no title larger than its section label
  'A5 Composer + routing': 'Which room?', // the composer has no title; its first section label stands in
  'A21 DM locked': 'Inbox opens once' // the locked-inbox message is the screen's only text
};
{
  const tagRe = /<(button|div|span|h[1-6]|p)\b([^>]*)>|<\/(button)>/g;
  const screens = [...markup.matchAll(/data-screen-label="([^"]+)"/g)].map((m) => ({ label: m[1], at: m.index }));
  const edits = [];
  const chosen = [];
  for (let i = 0; i < screens.length; i++) {
    const lo = screens[i].at, hi = screens[i + 1]?.at ?? markup.length;
    const block = markup.slice(lo, hi);
    const anchor = H1_BY_SCREEN[screens[i].label];
    const hidden = H1_HIDDEN_BY_SCREEN[screens[i].label];
    if (hidden) {
      const rootEnd = markup.indexOf('>', lo);
      edits.push({ at: rootEnd + 1, insert: `<div role="heading" aria-level="1" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">${hidden}</div>` });
      chosen.push(`${screens[i].label} → (hidden) ${hidden}`);
      continue;
    }
    let pick = null, depth = 0;
    tagRe.lastIndex = 0;
    let m;
    while ((m = tagRe.exec(block)) !== null) {
      if (m[3] === 'button') { depth = Math.max(0, depth - 1); continue; }
      if (m[1] === 'button') { depth++; continue; }
      if (depth > 0) continue;
      const attrs = m[2];
      const size = Number(attrs.match(/font-size:(\d+)px/)?.[1] ?? 0);
      const textStart = m.index + m[0].length;
      const text = block.slice(textStart, block.indexOf('<', textStart)).trim();
      const ok = anchor ? text.startsWith(anchor) : /font-weight:700/.test(attrs) && size >= 16 && text && !/^\d+$/.test(text);
      if (ok) { pick = { at: lo + m.index + m[0].length - 1, text }; break; }
    }
    if (!pick) { chosen.push(`${screens[i].label} → (NONE)`); continue; }
    edits.push({ at: pick.at, insert: ' role="heading" aria-level="1"' }); chosen.push(`${screens[i].label} → ${pick.text.slice(0, 40)}`);
  }
  const missing = chosen.filter((c) => c.endsWith('(NONE)'));
  if (missing.length) fail(`heading seam: no title element on ${missing.length} screen(s) — add each to H1_BY_SCREEN by its text, or to H1_HIDDEN_BY_SCREEN: ${missing.join('; ')}`);
  for (const e of edits.sort((x, y) => y.at - x.at)) markup = markup.slice(0, e.at) + e.insert + markup.slice(e.at);
  console.log(`heading seam: ${edits.length} screens given a level-1 heading`);
  if (process.env.CONVERT_VERBOSE) console.log(chosen.join('\n'));
}

// INSERT SEAM (M6; accessibility addendum v3.4 E4) — a visible Report button on every feed post
// and every room message. The design promises "Report any message with a long press" and draws
// no control; a gesture is not a control, so a button is added, styled by borrowing the design's
// own Report pill (A20) — nothing typed by hand — at the §9 48 dp target height, since this control is ours, not the design's. Each anchor must match exactly once.
{
  const a20 = markup.indexOf('data-screen-label="A20 DM conversation"');
  const rep = markup.indexOf('>Report<', a20);
  const btnStart = markup.lastIndexOf('<button', rep);
  const style = markup.slice(btnStart, rep).match(/style="([^"]*)"/)?.[1];
  if (a20 < 0 || rep < 0 || !style) fail('insert seam: could not borrow the A20 Report pill style');
  const pill = (handler) => `<button sc-camel-on-click="{{ ${handler} }}" style="${style};margin-left:auto;height:48px;min-height:48px">Report</button>`;
  // M5.4: an easy Block beside the DM header's Report (MDR safety design) — the same borrowed pill style, the label a binding
  const blockPill = `<button sc-camel-on-click="{{ blockDm }}" style="${style};height:32px">{{ blockDmLabel }}</button>`;
  const insertAfterClose = (needle, what, insert) => {
    const at = markup.indexOf(needle);
    if (at < 0 || markup.indexOf(needle, at + 1) >= 0) fail(`insert seam "${what}" must match exactly once`);
    const close = markup.indexOf('</button>', at);
    markup = markup.slice(0, close + '</button>'.length) + insert + markup.slice(close + '</button>'.length);
  };
  insertAfterClose('sc-camel-on-click="{{ reportDm }}"', 'dm block pill', blockPill);
  // L48: the A20 header now carries Report + Block; it wraps instead of overflowing under WCAG text spacing
  { const lab = markup.indexOf('data-screen-label="A20 DM conversation"'); const d = markup.indexOf('<div style="', lab + 10); if (lab < 0 || d < 0 || d - lab > 400) fail('dm header seam not found'); const ins = d + '<div style="'.length; markup = markup.slice(0, ins) + 'flex-wrap:wrap;row-gap:6px;' + markup.slice(ins); }
  // feed post: right after the Solidarity button, inside the same action row
  insertAfterClose('sc-camel-on-click="{{ p.solidarity }}"', 'post Report', pill('p.report'));
  // L184 (7 Nov "never cut off"): beside two stretching buttons the post's Report was pushed past the edge on a phone;
  // the row now wraps, so Report drops to its own line when there is no room (as the A20 header does)
  {
    const needle = 'sc-camel-on-click="{{ p.respect }}"';
    const r = markup.indexOf(needle);
    const row = markup.lastIndexOf('<div style="', r);
    if (r < 0 || markup.indexOf(needle, r + 1) >= 0 || row < 0 || r - row > 120) fail('post action row seam must match exactly once');
    const ins = row + '<div style="'.length;
    markup = markup.slice(0, ins) + 'flex-wrap:wrap;row-gap:8px;' + markup.slice(ins);
    // and the two reactions reach the §9 48 dp touch target (the design draws them 46 px)
    for (const h of ['p.respect', 'p.solidarity']) {
      const at = markup.indexOf(`sc-camel-on-click="{{ ${h} }}"`);
      const s = markup.indexOf('height:46px', at);
      if (at < 0 || s < 0 || s - at > 120) fail(`post action row seam: ${h} height not found`);
      markup = markup.slice(0, s) + 'height:48px' + markup.slice(s + 'height:46px'.length);
    }
  }
  // room message: a row under each bubble, inside the message loop
  const loop = markup.indexOf('as="m"', markup.indexOf('{{ room.msgs }}'));
  const end = markup.indexOf('</sc-for>', loop);
  if (loop < 0 || end < 0) fail('insert seam: room message loop not found');
  markup = markup.slice(0, end) + `<div style="display:flex;flex-direction:{{ m.dir }}">${pill('m.report')}</div>` + markup.slice(end);
}

// F82: what comes after the request line on A8 (who it went as, where it is, writing instead, the heavy-day part) is one
// hand-written component, never markup typed into the design. The marker becomes <HelpMore /> in the output below.
const HELP_MORE = '<div data-host-slot="help-more"></div>';

// TICKET-STATUS SEAM (L93, F-009; canonical 7 Nov tick model) — one plain line UNDER the numbers on A8, never in place
// of them: whether his "I'm not safe" request reached the on-call team ("Sent to the on-call team" only after the
// server confirms). The style is borrowed from A8's own note under the numbers — nothing typed by hand.
{
  const a8 = markup.indexOf('data-screen-label="A8 Help"');
  const loop = markup.indexOf('<sc-for list="{{ lines }}"', a8);
  const end = markup.indexOf('</sc-for>', loop);
  const note = markup.indexOf('<div style="', end);
  const style = markup.slice(note, note + 300).match(/^<div style="([^"]*)"/)?.[1];
  const nextScreen = markup.indexOf('data-screen-label=', a8 + 1);
  if (a8 < 0 || loop < 0 || end < 0 || !style || (nextScreen > 0 && loop > nextScreen)) fail('ticket-status seam: the A8 lines loop or its note was not found inside A8');
  const at = end + '</sc-for>'.length;
  // L133 (N2; operator 24 Oct): with no standing Crisis-features consent, the question asked in the moment, under the
  // numbers. The Yes button borrows the style of A7's own "I'm not safe right now" button; No borrows the note's.
  const a7 = markup.indexOf('data-screen-label="A7 Crisis routing"');
  const notSafe = markup.indexOf(">I'm not safe right now<", a7);
  const a7btn = markup.lastIndexOf('<button', notSafe);
  const btnStyle = markup.slice(a7btn, notSafe).match(/ style="([^"]*)"/)?.[1];
  if (a7 < 0 || notSafe < 0 || !btnStyle) fail('ask-now seam: A7\'s "I\'m not safe right now" button style was not found');
  const askNow = `<sc-if value="{{ askNow }}"><div data-host="ask-now" role="group" aria-labelledby="ask-now-q" style="${style};padding-bottom:14px"><sc-if value="{{ askNowEarly }}"><p style="margin:0 0 6px">{{ askNowEarly }}</p></sc-if><p id="ask-now-q" role="alert" style="margin:0 0 10px;font-weight:600">{{ askNowQuestion }}</p><sc-if value="{{ askNowWho }}"><p style="margin:0 0 10px">{{ askNowWho }}</p></sc-if><div style="display:flex;flex-direction:column;gap:10px"><button sc-camel-on-click="{{ askNowYes }}" style="${btnStyle};min-height:56px;font-size:16px">{{ askNowYesLabel }}</button><button sc-camel-on-click="{{ askNowNotHim }}" style="${btnStyle};min-height:56px;font-size:16px">{{ askNowNotHimLabel }}</button><button sc-camel-on-click="{{ askNowNo }}" style="${style};min-height:48px;background:transparent;border:0;text-align:left;cursor:pointer;padding:0">{{ askNowNoLabel }}</button></div></div></sc-if>`;
  // L305 (operator, 10 Nov: "I'm not safe" under HELP on Home): under the numbers, the same button as A7, in A7's own
  // words and style, for a signed-in man with nothing already in flight. The numbers stay first and unchanged.
  const notSafeLabel = markup.slice(notSafe + 1, markup.indexOf('<', notSafe + 1));
  const helpNotSafe = `<sc-if value="{{ helpNotSafe }}"><div data-host="help-not-safe" style="${style};padding-bottom:14px"><button sc-camel-on-click="{{ helpNotSafeTap }}" style="${btnStyle};min-height:56px;font-size:16px">${notSafeLabel}</button></div></sc-if>`;
  markup = markup.slice(0, at) + `<sc-if value="{{ ticketDemo }}"><div data-host="demo-request" role="status" style="${style};font-weight:600;padding-bottom:14px">{{ ticketDemo }}</div></sc-if><sc-if value="{{ ticketLine }}"><div data-host="ticket-status" role="status" style="${style};font-weight:600;padding-bottom:14px">{{ ticketLine }}<sc-if value="{{ ticketLink }}"> <a href="/care" data-sveltekit-reload style="display:inline-block;min-height:48px;line-height:48px;color:inherit">{{ ticketLink }}</a></sc-if></div></sc-if>` + askNow + helpNotSafe + HELP_MORE + markup.slice(at);
}

// BOOK SEAM (M3.6) — A24's confirm button has no handler in the design. Matched by its unique
// background binding; the click goes to wire.js (`confirmBooking`), which asks the server for the
// session and leaves the design's own label/colour logic untouched.
{
  const needle = 'background:{{ bookBg }}';
  const at = markup.indexOf(needle);
  if (at < 0 || markup.indexOf(needle, at + 1) >= 0) fail('book seam: the A24 confirm button must match exactly once');
  const btn = markup.lastIndexOf('<button', at);
  if (btn < 0 || at - btn > 200 || markup.slice(btn, at).includes('sc-camel-on-click')) fail('book seam: the A24 confirm button already has a handler');
  markup = markup.slice(0, btn + '<button'.length) + ' sc-camel-on-click="{{ confirmBooking }}"' + markup.slice(btn + '<button'.length);
}

// INPUT SEAMS — a text box + send button the design draws but never wires (static in the
// mock-up). Matched by the input's unique placeholder; the send button is the next <button>.
const INPUTS = [
  { placeholder: 'Say something, mfethu', value: 'roomText', onChange: 'onRoomText', send: 'sendRoomMsg' }
];
for (const inp of INPUTS) {
  const needle = `placeholder="${inp.placeholder}"`;
  const at = markup.indexOf(needle);
  if (at < 0 || markup.indexOf(needle, at + 1) >= 0) fail(`input seam "${inp.placeholder}" must match exactly once`);
  const tagStart = markup.lastIndexOf('<input', at);
  const tagEnd = markup.indexOf('>', at);
  if (tagStart < 0 || /sc-camel-on-change|value=/.test(markup.slice(tagStart, tagEnd))) fail(`input seam "${inp.placeholder}": the design already wires this input`);
  const btn = markup.indexOf('<button', tagEnd);
  const btnEnd = markup.indexOf('>', btn);
  if (btn < 0 || btn - tagEnd > 40 || markup.slice(btn, btnEnd).includes('sc-camel-on-click')) fail(`input seam "${inp.placeholder}": no handler-free send button right after it`);
  // insert the later one first so earlier offsets stay valid
  markup = markup.slice(0, btn + '<button'.length) + ` sc-camel-on-click="{{ ${inp.send} }}"` + markup.slice(btn + '<button'.length);
  markup = markup.slice(0, tagStart + '<input'.length) + ` value="{{ ${inp.value} }}" sc-camel-on-change="{{ ${inp.onChange} }}"` + markup.slice(tagStart + '<input'.length);
}

// LAYOUT SEAM — the design lays its language pills out for THREE languages on one line. The
// operator made it five (language addendum v1.3), which cannot fit a 320 px phone, so every
// pill row is allowed to wrap. Nothing else about the row changes.
{
  const needle = '<sc-for list="{{ langs }}"';
  let from = 0, rows = 0;
  for (;;) {
    const at = markup.indexOf(needle, from);
    if (at < 0) break;
    const open = markup.lastIndexOf('<div style="', at);
    if (open < 0 || /<\/div>/.test(markup.slice(open, at))) fail('language pill row: parent <div style> not found');
    const ins = open + '<div style="'.length;
    markup = markup.slice(0, ins) + 'flex-wrap:wrap;row-gap:4px;' + markup.slice(ins);
    // L48: a row that must not shrink cannot wrap either — let it shrink (no change at normal spacing)
    { const end = markup.indexOf('"', ins); const st = markup.slice(ins, end); if (st.includes('flex-shrink:0')) markup = markup.slice(0, ins) + st.replace('flex-shrink:0', 'flex-shrink:1;min-width:0') + markup.slice(end); }
    from = at + needle.length + 'flex-wrap:wrap;row-gap:4px;'.length;
    rows++;
  }
  if (rows === 0) fail('no language pill rows found');
}

// TARGET SEAM (G2, 30 Sep) — WCAG 2.2 SC 2.5.8: a tap target is at least 24×24 CSS px or has room
// around it. The design's author-name button in a post header is bare text (padding 0, 15 px), so a
// short name like "Jo" is a target about 20 px tall. axe's target-size rule found it on the home feed
// once the sweep switched that rule on. The button gets a 24 px minimum box; its text, colour and
// position are unchanged (it is already centred in a flex row).
{
  const needle = 'sc-camel-on-click="{{ p.openMember }}" style="';
  let from = 0, n = 0;
  for (;;) {
    const at = markup.indexOf(needle, from);
    if (at < 0) break;
    const ins = at + needle.length;
    markup = markup.slice(0, ins) + 'min-height:24px;min-width:24px;' + markup.slice(ins);
    from = ins;
    n++;
  }
  if (n === 0) fail('target seam: the post author-name button (p.openMember) was not found');
}

// TARGET SEAM (L70, 1 Oct) — the post's reaction row is one flex line: the emoji buttons (30×30),
// "Sticker" and, on some posts, a nowrap "request a rally" button. At 320 px with wider font metrics
// (CI's Linux Chromium) the line overflows and flex SHRINKS the emoji buttons below 24 px (SC 2.5.8;
// found by CI run 36798815196, not reproducible on Windows). The row may now wrap, and an emoji button
// may never shrink — at normal width nothing moves; on a narrow screen the labels take a second line.
{
  const needle = '<sc-for list="{{ emojis }}"';
  const at = markup.indexOf(needle);
  if (at < 0 || markup.indexOf(needle, at + 1) >= 0) fail('emoji row seam: expected exactly one emoji row');
  const open = markup.lastIndexOf('<div style="', at);
  if (open < 0 || /<\/div>/.test(markup.slice(open, at))) fail('emoji row seam: parent <div style> not found');
  const btn = '<button style="width:30px;height:30px;';
  const b = markup.indexOf(btn, at);
  if (b < 0 || b - at > 200) fail('emoji row seam: emoji button not found right inside the row');
  markup = markup.slice(0, b) + '<button style="flex-shrink:0;width:30px;height:30px;' + markup.slice(b + btn.length);
  const ins = open + '<div style="'.length;
  markup = markup.slice(0, ins) + 'flex-wrap:wrap;row-gap:6px;' + markup.slice(ins);
}

// LABEL SEAM (L184) — the design types one badge in capitals ("VERIFIED") instead of styling it uppercase, so the
// label font (tools/gen-tokens.mjs keys on text-transform:uppercase) missed it. Adding the style changes nothing visible.
{
  const re = /(<span style=")([^"]*)(">VERIFIED<\/span>)/g;
  const n = (markup.match(re) ?? []).length;
  if (n !== 3) fail(`label seam: expected the design's 3 VERIFIED badges, found ${n}`);
  markup = markup.replace(re, (_, a, s, b) => (s.includes('text-transform') ? a + s + b : `${a}${s};text-transform:uppercase${b}`));
}

// PLAIN SEAM (L182, 9 Nov) — the composer's distress routing card is crisis wording, so it keeps the phone's own fonts
// like A7 and A8 (CLAUDE.md §2: crisis copy plain) while the rest of the composer takes the website's. The card is the
// first element inside the design's `distress` condition; it is marked, and tools/gen-tokens.mjs styles [data-plain].
// The DM thread's "If tonight is heavy" card (A20, `dmDistress`) is crisis wording too (review of L182).
for (const cond of ['distress', 'dmDistress']) {
  const needle = `<sc-if value="{{ ${cond} }}"`;
  const at = markup.indexOf(needle);
  if (at < 0 || markup.indexOf(needle, at + 1) >= 0) fail(`plain seam: the ${cond} card must match exactly once`);
  const div = markup.indexOf('<div ', at);
  if (div < 0 || div - at > 120) fail(`plain seam: no card right inside the ${cond} condition`);
  markup = markup.slice(0, div + '<div'.length) + ' data-plain=""' + markup.slice(div + '<div'.length);
}

// LAYOUT SEAM (L77, 1 Oct) — the design's rounded cards (`border-radius:18px;background:#F0E8DE;overflow:hidden`,
// eight of them: consents, privacy, settings, profile, room settings) sit in scrolling flex columns. A flex
// item with overflow:hidden has no automatic minimum height, so it may SHRINK to fit the column — WebKit
// does, Chromium does not — clipping the card and letting the next block overlap it: on the privacy centre
// the "Download your data" button covered the fourth consent switch (found by axe target-size in the
// WebKit run). A card never shrinks; the column scrolls instead. Nothing moves where it already fit.
{
  const card = /style="([^"]*?)border-radius:18px;background:#F0E8DE;overflow:hidden"/g;
  const n = (markup.match(card) ?? []).length;
  if (n !== 8) fail(`card layout seam: expected the design's 8 rounded cards, found ${n}`);
  markup = markup.replace(card, 'style="flex-shrink:0;$1border-radius:18px;background:#F0E8DE;overflow:hidden"');
}

// LAYOUT SEAM (L77, 2 Oct) — the four message bars (room, rally, DM, session) put a `flex:1` text box beside the
// round Send button. A text box keeps its built-in minimum width (about 20 characters) unless told otherwise,
// so under the WCAG 1.4.12 text-spacing override with a wide font (Linux Firefox's DejaVu Sans; reproduced
// locally with Verdana) the box would not shrink and pushed Send 24 px off a 320 px screen (CI run 36980020815).
// min-width:0 lets the box give way; Send always stays on screen. At normal spacing nothing moves.
{
  const bar = /<input ([^>]*?)style="flex:1;height:44px;border-radius:22px;/g;
  const n = (markup.match(bar) ?? []).length;
  if (n !== 4) fail(`message bar seam: expected the design's 4 message bars, found ${n}`);
  markup = markup.replace(bar, '<input $1style="flex:1;min-width:0;height:44px;border-radius:22px;');
}

// LAYOUT SEAM — the landing is drawn for an 874 px-tall phone and cannot scroll, so on a short
// phone (640 px is common on entry-level Androids) the language pills and the "no account
// needed" line fall below the fold and are unreachable. The landing may scroll. Found 22 Sep.
{
  const needle = 'data-screen-label="A0 Landing" style="';
  const at = markup.indexOf(needle);
  if (at < 0) fail('A0 landing root not found for the scroll seam');
  markup = markup.slice(0, at + needle.length) + 'overflow-y:auto;' + markup.slice(at + needle.length);
}

const BINDING = /\{\{\s*([^}]*?)\s*\}\}/g;
const IDENT_PATH = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;
const scope = []; // loop variable names currently in scope

function expr(raw) {
  const e = raw.trim();
  if (/^(true|false|null|-?\d+(\.\d+)?)$/.test(e)) return e;
  if (!IDENT_PATH.test(e)) fail(`binding outside the name/name.field grammar: {{ ${e} }}`);
  const root = e.split('.')[0];
  return scope.includes(root) ? e : `v.${e}`;
}
const escText = (s) => s.replace(/[{}]/g, (c) => `{'${c}'}`);
function convertText(s) {
  let out = '', last = 0, m;
  BINDING.lastIndex = 0;
  while ((m = BINDING.exec(s)) !== null) {
    out += escText(s.slice(last, m.index)) + `{${expr(m[1])}}`;
    last = m.index + m[0].length;
  }
  return out + escText(s.slice(last));
}
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function convertAttrs(attrStr) {
  const out = [];
  const re = /([^\s=]+)(?:\s*=\s*"([^"]*)")?/g;
  let m;
  while ((m = re.exec(attrStr)) !== null) {
    let [, name, value] = m;
    if (name === '/') continue;
    if (name.startsWith('hint-')) continue;
    if (name.startsWith('sc-camel-')) {
      name = camel(name.slice('sc-camel-'.length));
      if (name === 'onClick') name = 'onclick';
      else if (name === 'onChange') name = 'oninput'; // React onChange fires per keystroke
      else if (/^on[A-Z]/.test(name)) name = name.toLowerCase();
    }
    if (value === undefined) { out.push(name); continue; }
    const whole = value.match(/^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/);
    // handler name survives as data-action so audits can find e.g. the help control on any screen
    if (whole && name === 'onclick') out.push(`data-action="${whole[1].trim()}"`);
    // F61: before the app's code runs, or if it never does, the browser itself takes this button to /help (MockupApp's form)
    if (whole && name === 'onclick' && ['goHelp', 'goCrisis', 'crisisNotSafe', 'writeInstead'].includes(whole[1].trim())) out.push('form="help-now"');
    if (whole) out.push(`${name}={${expr(whole[1])}}`);
    else out.push(`${name}="${convertText(value).replace(/"/g, '&quot;')}"`);
  }
  return out.length ? ' ' + out.join(' ') : '';
}

// ARIA SEAM — the design draws icon-only buttons (a chevron, a magnifier, a paper plane…) with no
// text, so a screen reader announces "button". Each gets an aria-label: by the design's own handler
// name, or — for the few handler-free ones — by screen + position. A text-less button with no
// mapping FAILS the conversion and names itself, so no unnamed control can slip through.
// Labels are screen-reader-only English ⟦COPY-UNREVIEWED⟧; "{{ m.label }}" is the design's own word.
// A2/E3 (accessibility addendum v3.4): names are BINDINGS into the i18n table (wire.js supplies v.a11y
// from src/lib/generated/i18n for the active language, English when unsupplied) so they translate
// and a voice-control user can say them. "{{ m.label }}" is the design's own mood word.
const ARIA_BY_ACTION = {
  back: '{{ a11y.back }}', goSearch: '{{ a11y.search }}', goNotifs: '{{ a11y.notifications }}',
  sendRoomMsg: '{{ a11y.send }}', sendDm: '{{ a11y.send }}', sendComment: '{{ a11y.send }}',
  'm.pick': '{{ m.label }}'
};
const ARIA_BY_SCREEN = {
  // screen label → nth text-less handler-free button on that screen → label
  'E5 Session thread': { 1: '{{ a11y.send }}' } // the session reply button; the design draws it, never wires it
};
const ariaCounts = { labelled: 0 };
let currentScreen = '(outside a screen)';
const perScreenUnnamed = {};

// SCROLL SEAM — every region the design lets scroll must be reachable from a keyboard.
let scrollRegions = 0;

let svelte = '';
const counts = { if: 0, each: 0, click: 0, bindings: (markup.match(BINDING) || []).length, screens: 0 };
const tokenRe = /<!--[\s\S]*?-->|<\/([A-Za-z][\w-]*)\s*>|<([A-Za-z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>/g;
let pos = 0, tk;
const forStack = [];
while ((tk = tokenRe.exec(markup)) !== null) {
  svelte += convertText(markup.slice(pos, tk.index));
  pos = tk.index + tk[0].length;
  if (tk[0].startsWith('<!--')) continue; // design comments dropped
  const [, closeTag, openTag, attrs, selfClose] = tk;
  if (closeTag) {
    if (closeTag === 'sc-if') svelte += '{/if}';
    else if (closeTag === 'sc-for') { svelte += '{/each}'; scope.splice(scope.lastIndexOf(forStack.pop()), 1); }
    else svelte += `</${closeTag}>`;
    continue;
  }
  if (openTag === 'sc-if') {
    const v = attrs.match(/value="\{\{\s*([^}]*?)\s*\}\}"/);
    if (!v) fail(`<sc-if> without a value binding: ${attrs}`);
    svelte += `{#if ${expr(v[1])}}`;
    counts.if++;
  } else if (openTag === 'sc-for') {
    const l = attrs.match(/list="\{\{\s*([^}]*?)\s*\}\}"/);
    const a = attrs.match(/\bas="([A-Za-z_$][\w$]*)"/);
    if (!l || !a) fail(`<sc-for> without list/as: ${attrs}`);
    svelte += `{#each ${expr(l[1])} as ${a[1]}}`; // list resolved BEFORE the loop var enters scope
    scope.push(a[1]);
    forStack.push(a[1]);
    counts.each++;
  } else {
    const sl = attrs.match(/data-screen-label="([^"]*)"/);
    if (sl) { counts.screens++; currentScreen = sl[1]; }
    if (/sc-camel-on-click=/.test(attrs)) counts.click++;
    let extra = '';
    if (openTag === 'button' && !/\baria-label=/.test(attrs)) {
      const end = markup.indexOf('</button>', pos);
      if (end < 0) fail('unclosed <button>');
      const inner = markup.slice(pos, end).replace(/<svg\b[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
      if (!/\S/.test(inner)) {
        const action = attrs.match(/sc-camel-on-click="\{\{\s*([^}]*?)\s*\}\}"/)?.[1];
        let label = action ? ARIA_BY_ACTION[action] : undefined;
        if (!action) { const n = (perScreenUnnamed[currentScreen] = (perScreenUnnamed[currentScreen] ?? 0) + 1); label = ARIA_BY_SCREEN[currentScreen]?.[n]; if (!label) fail(`ARIA seam: text-less handler-free <button> #${n} on "${currentScreen}" has no label — add ARIA_BY_SCREEN['${currentScreen}'][${n}]  (${markup.slice(tk.index, tk.index + 90).replace(/\s+/g, ' ')}…)`); }
        else if (!label) fail(`ARIA seam: text-less <button> with handler "${action}" on "${currentScreen}" has no label — add ARIA_BY_ACTION['${action}']`);
        extra += ` aria-label="${label}"`;
        ariaCounts.labelled++;
      }
    }
    if (/overflow(-y)?:\s*auto/.test(attrs) && !/\btabindex=/.test(attrs)) { extra += ' tabindex="0"'; scrollRegions++; }
    svelte += `<${openTag}${convertAttrs(attrs + extra)}${selfClose ? ' /' : ''}>`;
  }
}
svelte += convertText(markup.slice(pos));
if (forStack.length) fail('unbalanced <sc-for>');
if (counts.screens !== 40) fail(`expected 40 labelled screens inside the phone frame, found ${counts.screens}`);
console.log(`aria seam: ${ariaCounts.labelled} icon-only buttons labelled; scroll seam: ${scrollRegions} scroll regions made focusable`);
if (/\{\{|sc-camel-|<sc-|hint-/.test(svelte)) fail('unconverted design-tool syntax survived');

// ---------- logic script ----------
const ls = template.lastIndexOf('<script type="text/x-dc"');
const le = template.indexOf('>', ls);
let logic = template.slice(le + 1, template.indexOf('</script>', le));
const rDef = /const R = p => \{[^\n]*\};\n/;
if (!rDef.test(logic)) fail('resource resolver R not found in logic script');
// seam 1: assets resolve to site-absolute paths instead of the bundler's blob map
logic = logic.replace(rDef, "const R = p => '/' + p;\n");
if (!/class Component extends DCLogic/.test(logic)) fail('class Component extends DCLogic not found');

// COLOUR SEAM — operator-decided token overrides (docs/extracted/overrides/tokens.override.json,
// 23 Sep 2026: three tokens darkened for AA contrast). The design file keeps its own values; the
// generated screens and the logic's palette constants carry the overridden ones, so the app and
// the tokens module agree. Every substitution is counted; a superseded hex that survives fails.
{
  const { superseded } = loadPalette();
  for (const o of superseded) {
    const re = new RegExp(o.from, 'gi');
    const inMarkup = (svelte.match(re) || []).length;
    const inLogic = (logic.match(re) || []).length;
    svelte = svelte.replace(re, o.to);
    logic = logic.replace(re, o.to);
    console.log(`colour seam: ${o.token} ${o.from} → ${o.to} (${inMarkup} in markup, ${inLogic} in logic)`);
    if ((svelte + logic).match(re)) fail(`colour seam: ${o.from} still present after substitution`);
  }
  // L149 theme seam (operator, 6 Nov): every palette colour becomes a variable, so the look lives in one place
  // (tools/gen-tokens.mjs + docs/extracted/overrides/theme.website.json) and help and crisis screens can stay plain.
  const theme = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'theme.website.json'), 'utf8'));
  for (const { from, name } of theme.map) {
    const re = new RegExp(from + '(?:' + (from.length === 4 ? 'FFF' : '') + ')?\\b', 'gi');
    const count = (svelte.match(re) || []).length + (logic.match(re) || []).length;
    if (!count) fail(`theme seam: ${from} not found`);
    svelte = svelte.replace(re, `var(--t-${name})`);
    logic = logic.replace(re, `var(--t-${name})`);
    console.log(`theme seam: ${from} → --t-${name} (${count})`);
  }
}

// L402 TEXT-SIZE SEAM (post-demo workstream 2; N31 "easier reading", WCAG 1.4.4): every fixed text size scales with
// his on-phone setting (--access-text, set on <html> by src/lib/access-prefs.js; 1 when unset, so the design is
// unchanged at normal size). A box with a fixed height but no fixed width holds a line of text (a pill, a button, a
// row): its height becomes a minimum, so larger text grows the box instead of being cut off. Boxes with both a width
// and a height (avatars, icons, dots) keep their size.
{
  let sized = 0;
  let grown = 0;
  svelte = svelte.replace(/font-size:(\d+(?:\.\d+)?)px/g, (_, n) => { sized++; return `font-size:calc(${n}px * var(--access-text, 1))`; });
  // L402 review: a bar or divider (12 px or less) keeps its height; a box whose children size themselves in % of it
  // (the heat-bar chart) keeps its height, or the bars collapse; a box that already has a min-height takes the larger.
  let kept = 0;
  svelte = svelte.replace(/style="([^"]*)"/g, (whole, css, at) => {
    const h = css.match(/(^|;)\s*height:\s*(\d+(?:\.\d+)?)px/);
    if (!h || /(^|;)\s*width:\s*\d/.test(css)) return whole;
    const px = Number(h[2]);
    const inner = svelte.slice(at + whole.length, at + whole.length + 600);
    if (px <= 12 || /height:\s*(\{|\d+(?:\.\d+)?%)/.test(inner.split('</')[0])) { kept++; return whole; }
    grown++;
    // every height and min-height on the box becomes one floor, the largest of them, where the first one stood
    const floors = [...css.matchAll(/(?:^|;)\s*(?:min-)?height:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
    let first = true;
    const out = css.replace(/(^|;)(\s*)(?:min-)?height:\s*\d+(?:\.\d+)?px/g, (_, sep, sp) => {
      if (!first) return '';
      first = false;
      return `${sep}${sp}min-height:${Math.max(...floors)}px`;
    }).replace(/^;/, '');
    return `style="${out}"`;
  });
  if (/(^|[;"])\s*font-size:\s+\d/.test(svelte) || /(^|[;"])\s*height:\s+\d/.test(svelte)) fail('text-size seam: a spaced "font-size: N" or "height: N" form appeared: extend the seam');
  // the design computes two sizes in its logic (a post's text, '15px' or '17px'): scaled the same way where they land
  svelte = svelte.replace(/font-size:\{([\w.]+)\}/g, (_, x) => { sized++; return `font-size:calc({${x}} * var(--access-text, 1))`; });
  if (!sized) fail('text-size seam: no font sizes found');
  if (/font-size:\d+(?:\.\d+)?px/.test(svelte)) fail('text-size seam: a fixed font size survived');
  console.log(`text-size seam: ${sized} font sizes scale with --access-text; ${grown} one-line boxes grow instead of clipping; ${kept} bars and chart boxes keep their height`);
}

// L410 NEVER-CUT-OFF SEAM (operator 7 Nov, "never-cut-off items"; WCAG 1.4.12; config/a11y-known.v0.json text-spacing
// entries search, dms, notifs): one-line text that the design cut off with an ellipsis now wraps, so all of it is always
// there; A26's header and filter rows may wrap instead of running off the screen. At normal size, text that fits is
// unchanged; text that didn't fit now shows in full on a second line instead of "…".
{
  const cut = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  const n = svelte.split(cut).length - 1;
  if (n !== 4) fail(`never-cut-off seam: expected 4 ellipsis cuts in the design, found ${n}`);
  svelte = svelte.split(cut).join('overflow-wrap:anywhere');
  const a26 = svelte.indexOf('data-screen-label="A26 Notifications"');
  const rows = [
    ['<div style="padding:64px 16px 6px;display:flex;align-items:center;gap:10px">', '<div style="padding:64px 16px 6px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">'],
    ['<div style="display:flex;gap:6px;padding:4px 20px 10px">', '<div style="display:flex;gap:6px;padding:4px 20px 10px;flex-wrap:wrap">']
  ];
  for (const [from, to] of rows) {
    const at = svelte.indexOf(from, a26);
    if (a26 < 0 || at < 0 || at - a26 > 2500) fail(`never-cut-off seam: A26 row not found: ${from}`);
    svelte = svelte.slice(0, at) + to + svelte.slice(at + from.length);
  }
  console.log('never-cut-off seam: 4 ellipsis cuts now wrap; A26 header and filter rows wrap');
}

// L411 ACCESS LINK SEAM (N31 / ON-08; post-demo workstream 2 item 5): the "Make it easier to read or hear" chip on the
// first screen (ON-08: "reachable early from the A0 chip"), below the help button, never between a man and the numbers;
// and an "Accessibility and read-aloud" row in S1 Settings, by Language (N31 sits in "Language and access"). Plain links
// to /access (the settings screen, L403); the route's code is in the precached build, so the in-app move needs no signal.
{
  const a0 = svelte.indexOf('data-screen-label="A0 Landing"');
  const note = '<div style="text-align:center;font-size:calc(12px * var(--access-text, 1));color:var(--t-muted);margin-top:2px">Help is always one tap away';
  const at = svelte.indexOf(note, a0);
  if (a0 < 0 || at < 0 || at - a0 > 5000) fail('access link seam: the A0 help note not found');
  const chip = '<a href="/access" data-access-link="chip" style="align-self:center;min-height:44px;display:inline-flex;align-items:center;padding:0 16px;border-radius:22px;border:1px solid var(--t-line);color:var(--t-text);font-size:calc(14px * var(--access-text, 1));font-weight:600;text-decoration:none">Make it easier to read or hear</a>\n    ';
  svelte = svelte.slice(0, at) + chip + svelte.slice(at);
  const s1 = svelte.indexOf('data-screen-label="S1 Settings"');
  const lang = '<div style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-bottom:1px solid var(--t-wash)"><div style="flex:1"><div style="font-size:calc(15px * var(--access-text, 1));font-weight:600">Language</div>';
  const li = svelte.indexOf(lang, s1);
  if (s1 < 0 || li < 0 || li - s1 > 6000) fail('access link seam: the S1 Language row not found');
  const row = '<a href="/access" data-access-link="settings" style="display:flex;align-items:center;gap:14px;min-height:48px;padding:14px 16px;border-bottom:1px solid var(--t-wash);color:var(--t-text);text-decoration:none"><div style="flex:1"><div style="font-size:calc(15px * var(--access-text, 1));font-weight:600">Accessibility and read-aloud</div><div style="font-size:calc(13px * var(--access-text, 1));color:var(--t-muted)">Text size, contrast, calm screen, read aloud</div></div><span aria-hidden="true" style="color:var(--t-line)">›</span></a>\n      ';
  svelte = svelte.slice(0, li) + row + svelte.slice(li);
  console.log('access link seam: A0 chip and S1 row link to /access');
}

// L416 SWITCH-ROLE SEAM (WCAG 4.1.2; session 1's open item 8; TalkBack plan J3): the A2b and S2 consent switches and the A18
// room switches are buttons drawn as switches. A screen reader now hears "switch, on/off". The state is read from the
// same knob position the screen draws (23px = on), which wire.js keeps true to the server's answer.
{
  for (const [action, expected] of [['c.toggle', 2], ['rs.toggle', 1]]) {
    const v = action.split('.')[0];
    const from = `<button data-action="${action}" onclick={${action}} style="`;
    const n = svelte.split(from).length - 1;
    if (n !== expected) fail(`switch-role seam: expected ${expected} ${action} button(s), found ${n}`);
    svelte = svelte.split(from).join(`<button data-action="${action}" onclick={${action}} role="switch" aria-checked={${v}.knobLeft === '23px'} style="`);
  }
  // L416 review: the letter drawn beside each consent switch is decoration: hidden, so the switch is named by its title
  const glyphs = svelte.match(/<div style="[^"]*">\{c\.glyph\}<\/div>/g) ?? [];
  if (glyphs.length !== 1) fail(`switch-role seam: expected 1 consent glyph (A2b; S2 draws none), found ${glyphs.length}`);
  svelte = svelte.replace(/<div style="([^"]*)">\{c\.glyph\}<\/div>/g, '<div aria-hidden="true" style="$1">{c.glyph}</div>');
  // A2's three tick boxes are checkboxes; ticked is drawn as a filled box (boxBg), which this reads
  const pcFrom = '<button data-action="pc.toggle" onclick={pc.toggle} style="';
  if (svelte.split(pcFrom).length !== 2) fail('switch-role seam: the A2 tick box changed');
  svelte = svelte.replace(pcFrom, `<button data-action="pc.toggle" onclick={pc.toggle} role="checkbox" aria-checked={pc.boxBg !== 'var(--t-surface)'} style="`);
  console.log('switch-role seam: A2b and S2 consent switches and A18 room switches are role="switch" with aria-checked; A2 tick boxes are checkboxes');
}

// L423 APPEARANCE SEAM (operator 10 Nov: "how to we get a light mode"): the design's S1 row said "Light only for now",
// which is no longer true. It becomes a link to the choice on /access, with words that say what it does.
{
  const s1 = svelte.indexOf('data-screen-label="S1 Settings"');
  const from = '<div style="display:flex;align-items:center;gap:14px;padding:14px 16px"><div style="flex:1"><div style="font-size:calc(15px * var(--access-text, 1));font-weight:600">Appearance</div><div style="font-size:calc(13px * var(--access-text, 1));color:var(--t-muted)">Light only for now</div></div><span style="font-size:calc(13px * var(--access-text, 1));color:var(--t-line)">Light</span></div>';
  const at = svelte.indexOf(from, s1);
  if (s1 < 0 || at < 0 || at - s1 > 8000) fail('appearance seam: the S1 Appearance row changed');
  const to = '<a href="/access#appearance" data-access-link="appearance" style="display:flex;align-items:center;gap:14px;min-height:48px;padding:14px 16px;color:var(--t-text);text-decoration:none"><div style="flex:1"><div style="font-size:calc(15px * var(--access-text, 1));font-weight:600">Appearance</div><div style="font-size:calc(13px * var(--access-text, 1));color:var(--t-muted)">Dark or light: your choice</div></div><span aria-hidden="true" style="font-size:calc(13px * var(--access-text, 1));color:var(--t-line)">›</span></a>';
  svelte = svelte.slice(0, at) + to + svelte.slice(at + from.length);
  console.log('appearance seam: S1 Appearance row links to the dark/light choice');
}

// L425 WEBSITE COMPONENTS AND SPACING SEAM (operator 10 Nov: "use the manus ui and make it look like the website";
// WEBSITE_LOOK_PROMPT steps 4–5; Projects/mcsaworld DESIGN.md §4–§5). The Manus screens keep their structure, flow and
// copy; these visual properties come from the website:
//  - buttons: 3px corners, no pills (icon circles stay round); the primary (ink-filled) button becomes the website's CTA:
//    ember fill, on-ember text, a 12px uppercase tracked label (Montserrat, by the existing uppercase rule), 52px tall,
//    22px sides; an outlined ghost becomes an ink-3 fill whose edge is its fill (outlines = fills);
//  - touch targets: at least 48px tall (the app's floor, stricter than the website's 44);
//  - gaps: the website's golden-ratio em scale (rel-3xs … rel-lg), snapped from the design's hand-picked pixels.
// Never inside the help (A8) or crisis (A7) screens or a [data-plain] region: they stay plain (CLAUDE.md §2).
{
  /** ranges [start, end) the seam must not touch; recomputed after each pass that changes the text's length (L429 review) */
  let plain = [];
  const findPlain = () => {
    plain = [];
    for (const label of ['A7 Crisis routing', 'A8 Help']) {
      const a = svelte.indexOf(`data-screen-label="${label}"`);
      if (a < 0) fail(`website seam: ${label} not found`);
      const b = svelte.indexOf('data-screen-label=', a + 20);
      plain.push([a, b < 0 ? svelte.length : b]);
    }
    for (let at = svelte.indexOf('data-plain=""'); at >= 0; at = svelte.indexOf('data-plain=""', at + 1)) {
      const open = svelte.lastIndexOf('<div', at);
      let depth = 0, i = open;
      const re = /<div\b|<\/div>/g; re.lastIndex = open;
      for (let m; (m = re.exec(svelte)); ) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) { i = re.lastIndex; break; } }
      plain.push([open, i]);
    }
  };
  findPlain();
  const isPlain = (pos) => plain.some(([a, b]) => pos >= a && pos < b);
  const counts = { corners: 0, primary: 0, ghost: 0, targets: 0, gaps: 0 };
  svelte = svelte.replace(/<button\b([^>]*?)style="([^"]*)"/g, (whole, attrs, css, pos) => {
    if (isPlain(pos)) return whole;
    let s = css;
    const fixedBox = /(^|;)\s*width:\s*\d/.test(s) && /(^|;)\s*(min-)?height:\s*\d/.test(s);
    // no pills: 8–20px corners on a button become 3px; 50% (icon circles) and square boxes keep theirs
    s = s.replace(/border-radius:(\d+)px/, (m, n) => (Number(n) >= 8 && Number(n) <= 20 && !fixedBox ? (counts.corners++, 'border-radius:3px') : m));
    const mh = Number((s.match(/min-height:(\d+)px/) ?? [])[1] ?? 0);
    const primary = /background:var\(--t-text\)/.test(s) && /color:var\(--t-surface\)/.test(s) && mh > 0 && mh <= 60 && !/text-align:left/.test(s);
    if (primary) {
      counts.primary++;
      s = s.replace('background:var(--t-text)', 'background:var(--w-ember)').replace('color:var(--t-surface)', 'color:var(--w-on-ember)')
        .replace(/font-size:calc\([^)]*\)\)?/, 'font-size:calc(12px * var(--access-text, 1))')
        .replace(/min-height:\d+px/, `min-height:${Math.max(52, mh)}px`)
        .replace(/font-weight:\d+/, 'font-weight:700');
      s += ';text-transform:uppercase;letter-spacing:0.14em;padding-left:22px;padding-right:22px';
    } else if (/border:1\.5px solid var\(--t-text\)/.test(s) && /background:transparent/.test(s)) {
      counts.ghost++;
      s = s.replace('border:1.5px solid var(--t-text)', 'border:1.5px solid var(--w-ink-3)').replace('background:transparent', 'background:var(--w-ink-3)');
    }
    // touch targets: 48px floor for a button that holds words (not a fixed icon box)
    if (!primary && !fixedBox && mh > 0 && mh < 48) { counts.targets++; s = s.replace(/min-height:\d+px/, 'min-height:48px'); }
    return `<button${attrs}style="${s}"`;
  });
  // the golden-ratio scale, in em (DESIGN.md §4), snapped from the design's pixels at the 16px base
  const REL = [['rel-3xs', 0.146], ['rel-2xs', 0.236], ['rel-xs', 0.382], ['rel-sm', 0.618], ['rel-md', 1], ['rel-lg', 1.618], ['rel-xl', 2.618]];
  const snap = (px) => REL.reduce((best, r) => (Math.abs(r[1] * 16 - px) < Math.abs(best[1] * 16 - px) ? r : best))[0];
  findPlain(); // the button pass lengthened the text: the positions of A7, A8 and [data-plain] moved
  svelte = svelte.replace(/(^|[;"])gap:(\d+)px/g, (m, pre, n, pos) => (isPlain(pos) ? m : (counts.gaps++, `${pre}gap:var(--${snap(Number(n))})`)));
  if (counts.primary < 10 || counts.corners < 50 || counts.gaps < 100) fail(`website seam: the design changed (${JSON.stringify(counts)})`);
  console.log(`website seam: ${counts.corners} pill corners → 3px; ${counts.primary} primary buttons → ember CTA; ${counts.ghost} ghost → ink-3 fill; ${counts.targets} targets → 48px; ${counts.gaps} gaps → golden-ratio em`);
}

// L405 UNAVAILABLE-TIME SEAM (config/a11y-known.v0.json "book"; WCAG 1.4.1, 4.1.2): the design paints two booking times
// as unavailable in a fixed light brown (about 2:1) and only makes them do nothing. Now they are disabled controls, named
// "not available", struck through (meaning not by colour alone), in the muted token. Generated, never hand-edited.
{
  const from = "return { label:t2, pick:()=> off ? null : this.setState({bookTime:i}), bg: on ? INK : (off ? PAPER : 'var(--t-surface)'), fg: on ? 'var(--t-surface)' : (off ? '#B7A08A' : INK), border: on ? INK : WASH };";
  if (logic.split(from).length !== 2) fail('unavailable-time seam: the design\'s bookTimes line changed');
  logic = logic.replace(from, from.replace('return { label:t2, ', 'return { label:t2, off, ').replace("'#B7A08A'", "'var(--t-muted)'"));
  const btn = '{#each v.bookTimes as bt}<button data-action="bt.pick" onclick={bt.pick} style="';
  if (svelte.split(btn).length !== 2) fail('unavailable-time seam: the booking time button changed');
  svelte = svelte.replace(btn, '{#each v.bookTimes as bt}<button data-action="bt.pick" onclick={bt.pick} disabled={bt.off} aria-label={bt.off ? `${bt.label}, not available` : undefined} style="text-decoration:{bt.off ? \'line-through\' : \'none\'};');
  console.log('unavailable-time seam: 2 booking times disabled, named "not available", struck through');
}

// L428: a fallback seam renders the design's value while wire.js supplies none (undefined); '' still drops or empties
for (const [bind, value] of Object.entries(FALLBACKS)) {
  // '' means "none" (drops the picture, empties the line); null/undefined mean "not supplied" and show the design's value
  const re = new RegExp(`(?<![\\w.$])v\\.${bind}\\b`, 'g');
  const n = (svelte.match(re) || []).length;
  if (n < 1) fail(`fallback seam "${bind}" not found in the generated screens`);
  svelte = svelte.replace(re, () => `(v.${bind} ?? ${JSON.stringify(value)})`); // a function: no $-patterns in the value
  console.log(`fallback seam: ${bind} (${n} use${n > 1 ? 's' : ''}), default ${JSON.stringify(value)}`);
}

// SCREEN SEAM (R6; operator 11 Nov: "Yes, roll it out" on docs/design/website-pass-2026-11-11) — a screen that has been
// rebuilt in the approved look is drawn by its own component in src/lib/screens/. The component reads the SAME view
// model (v): every word, handler, data-action and the order of things stay today's; only the look changes. The design's
// block for that screen is replaced whole, from its `{#if v.is.X}` line to its own column-0 `{/if}`. Each block must be
// found exactly once and must carry its own data-screen-label, or the conversion fails (drift is never silent). Help and
// crisis screens (A7, A8) are never in this list: they keep their own plain design.
const SCREENS = [
  { cond: 'v.is.home', label: 'A4 Home feed', component: 'HomeScreen' },
  { cond: 'v.is.rooms', label: 'A11 Room discovery', component: 'RoomsScreen', dropped: [{ placeholder: 'Search rooms, topics, tags', why: 'F25: rooms have no tags; it filters room names and what they are about' }] },
  { cond: 'v.is.room', label: 'A10 Room', component: 'RoomScreen' },
  { cond: 'v.is.roomSettings', label: 'A18 Room settings', component: 'RoomSettingsScreen', later: true },
  { cond: 'v.is.profile', label: 'A14 Profile', component: 'ProfileScreen', later: true },
  { cond: 'v.is.dms', label: 'A19 DM list', component: 'DmListScreen', later: true },
  { cond: 'v.is.dm', label: 'A20 DM conversation', component: 'DmScreen', later: true },
  { cond: 'v.is.notifs', label: 'A26 Notifications', component: 'NotifsScreen', later: true },
  { cond: 'v.is.search', label: 'A16 Search', component: 'SearchScreen', later: true },
  { cond: 'v.is.saved', label: 'A17 Saved', component: 'SavedScreen', later: true },
  { cond: 'v.is.member', label: 'A15 Member profile', component: 'MemberScreen', later: true },
  { cond: 'v.is.settings', label: 'S1 Settings', component: 'SettingsScreen' },
  { cond: 'v.is.learn', label: 'L1 Learn', component: 'LearnScreen', later: true },
  { cond: 'v.is.lesson', label: 'L2 Lesson', component: 'LessonScreen', later: true },
  { cond: 'v.is.bigbro', label: 'A25 My grootman', component: 'BigBroScreen', later: true },
  { cond: 'v.is.experts', label: 'A22 Find an expert', component: 'ExpertsScreen', later: true },
  { cond: 'v.is.expertProfile', label: 'A23 Expert profile', component: 'ExpertProfileScreen', later: true },
  { cond: 'v.is.book', label: 'A24 Book a session', component: 'BookScreen', later: true },
  { cond: 'v.is.composer', label: 'A5 Composer + routing', component: 'ComposerScreen' },
  { cond: 'v.is.rally', label: 'A12 Rally moment', component: 'RallyScreen', later: true },
  { cond: 'v.is.landing', label: 'A0 Landing', component: 'LandingScreen' },
  { cond: 'v.is.role', label: 'A1 Role fork', component: 'RoleScreen' },
  { cond: 'v.is.popia', label: 'A2 Informed consent (POPIA)', component: 'PopiaScreen' },
  { cond: 'v.is.consent', label: 'A2b Your data, your call', component: 'ConsentScreen', dropped: [{ link: '<a href="#" style="color:var(--t-text);font-weight:600">What each one means</a>', now: ['data-action="consentExplain"', 'data-action="consentNotice"'], why: 'the design\'s link goes nowhere; U12 (operator 8 Dec) made the same words a button that opens the explainer, with the full notice behind a second button' }] },
  { cond: 'v.is.privacy', label: 'S2 Privacy centre', component: 'PrivacyScreen', later: true },
  { cond: 'v.is.pro1', label: 'E1 Professional onboarding', component: 'ProOnboardScreen', later: true },
  { cond: 'v.is.pro2', label: 'E2 Verify credentials', component: 'ProVerifyScreen', later: true },
  { cond: 'v.is.pro3', label: 'E3 Verification status', component: 'ProStatusScreen', later: true },
  { cond: 'v.is.expert', label: 'E4 Expert dashboard', component: 'ExpertDashScreen', later: true },
  { cond: 'v.is.mod', label: 'D2 Moderator queue', component: 'ModQueueScreen', later: true, dropped: [{ action: 'f.pick', why: 'a filter over a demo queue; the real queue is filtered on the native /moderate page' }] },
  { cond: 'v.is.session', label: 'E5 Session thread', component: 'SessionScreen', later: true },
  { cond: 'v.is.health', label: 'D1 Room health', component: 'HealthScreen', later: true },
  { cond: 'v.is.escalation', label: 'D3 Escalation', component: 'EscalationScreen', later: true },
  { cond: 'v.ov.sticker', label: 'A6 Sticker picker', component: 'StickerSheet' },
  { cond: 'v.is.tabs', marker: 'data-action="tb.go"', component: 'TabBar' },
  { cond: 'v.ov.checkin', label: 'A9 Daily check-in', component: 'CheckinSheet' }
];
const NEVER = ['v.is.crisis', 'v.is.help'];
{
  const imports = ["  import LaterScreen from '../look/LaterScreen.svelte';"];
  for (const s of SCREENS) {
    if (NEVER.includes(s.cond)) fail(`screen seam: ${s.cond} is a help or crisis screen and keeps its own plain design`);
    const head = `\n{#if ${s.cond}}\n`;
    const at = svelte.indexOf(head);
    if (at < 0 || svelte.indexOf(head, at + 1) >= 0) fail(`screen seam: "{#if ${s.cond}}" must appear exactly once at column 0`);
    const end = svelte.indexOf('\n{/if}', at + head.length);
    const block = svelte.slice(at + head.length, end);
    const mark = s.label ? `data-screen-label="${s.label}"` : s.marker;
    if (end < 0 || !block.includes(mark)) fail(`screen seam: ${s.cond} block not found or not "${mark}"`);
    // drift is never silent (quality-gate review): every handler, link and input the design's block has must also be in
    // the rebuilt component, or the conversion fails and names what is missing
    const comp = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'screens', s.component + '.svelte'), 'utf8');
    // A screen may intentionally DROP a design data-action, but only one that the honest seam replaces with a native route
    // (21 Nov: in-phone staff decisions open /expert, /moderate, /review — never a phone-only copy). Each dropped action
    // MUST be stated with a reason, MUST actually be in the design block (so the list can never go stale), and is the only
    // thing the drift check is allowed to skip. Everything else the design has must still be in the rebuilt component.
    // A LINK may be dropped the same way (L743), named by its whole tag and words: that exact link must be the block's only
    // use of its address (a second one is never excused), and every control in `now` that replaces it must be in the component.
    const dropped = new Map((s.dropped ?? []).map((d) => [d.link ? (d.link.match(/ href="[^"]+"/) ?? [''])[0].slice(1) : d.href ? `href="${d.href}"` : d.placeholder ? `placeholder="${d.placeholder}"` : `data-action="${d.action}"`, d.why]));
    for (const d of (s.dropped ?? []).filter((x) => x.link)) {
      const href = (d.link.match(/ href="[^"]+"/) ?? [])[0];
      if (!href || block.split(d.link).length !== 2 || block.split(href).length !== 2) fail(`screen seam: ${s.component} declares dropping the link ${d.link}, but the design's ${s.label ?? s.cond} block does not have exactly that one link with that address`);
      const gone = (d.now ?? []).filter((n) => !comp.includes(n));
      if (!d.now?.length || gone.length) fail(`screen seam: ${s.component} drops the link ${d.link}, but what replaces it is missing: ${gone.join(', ') || 'nothing named'}`);
    }
    for (const token of dropped.keys()) if (!block.includes(token)) fail(`screen seam: ${s.component} declares dropping ${token}, but the design's ${s.label ?? s.cond} block has no such thing`);
    const need = [...new Set([...block.matchAll(/data-action="([^"]+)"/g)].map((m) => 'data-action="' + m[1] + '"')),
      ...new Set([...block.matchAll(/ href="([^"]+)"/g)].map((m) => 'href="' + m[1] + '"')),
      ...new Set([...block.matchAll(/placeholder="([^"]+)"/g)].map((m) => 'placeholder="' + m[1] + '"'))]
      .filter((n) => !dropped.has(n));
    const lost = need.filter((n) => !comp.includes(n));
    if (lost.length) fail(`screen seam: ${s.component} is missing what the design's ${s.label ?? s.cond} block has: ${lost.join(', ')}`);
    if (dropped.size) console.log(`screen seam: ${s.component} intentionally drops ${[...dropped.entries()].map(([t, w]) => `${t} (${w})`).join(', ')}`);
    svelte = svelte.slice(0, at + head.length) + (s.later ? `<LaterScreen load={() => import('../screens/${s.component}.svelte')} {v} />` : `<${s.component} {v} />`) + svelte.slice(end);
    if (!s.later) imports.push(`  import ${s.component} from '../screens/${s.component}.svelte';`); // later: fetched when opened (F26)
  }
  svelte = `<!--SCREEN-IMPORTS-->\n${imports.join('\n')}\n<!--/SCREEN-IMPORTS-->\n` + svelte;
  console.log(`screen seam: ${SCREENS.length} block(s) drawn by their rebuilt component (${SCREENS.map((s) => s.label ?? s.component).join(', ')})`);
}
{
  const slots = svelte.match(/<div data-host-slot="help-more">\s*<\/div>/g) ?? [];
  if (slots.length !== 1) fail(`help-more seam: expected one marker, found ${slots.length}`);
  svelte = svelte.replace(slots[0], '<HelpMore {v} />').replace('\n<!--/SCREEN-IMPORTS-->', "\n  import HelpMore from '../screens/HelpMore.svelte';\n<!--/SCREEN-IMPORTS-->");
}
const screenImports = svelte.slice(svelte.indexOf('<!--SCREEN-IMPORTS-->\n') + 22, svelte.indexOf('\n<!--/SCREEN-IMPORTS-->'));
svelte = svelte.slice(svelte.indexOf('<!--/SCREEN-IMPORTS-->') + 22);

// Lesson seam (L1112): the words of every lesson step came with the first visit, though only the Lesson screen shows them. They go
// to a file of their own, which only that screen imports. The logic keeps how many steps there are, and says which one he is at.
const STEPS = /(\{id:'(\w+)', title:'[^\n]*?) steps:\[\n([\s\S]*?)\n      \]\}/g;
const lessonSteps = [];
logic = logic.replace(STEPS, (_, head, id, body) => { lessonSteps.push(`  ${id}: [\n${body}\n  ]`); return `${head} steps:Array(${body.split("{kicker:").length - 1}).fill({})}`; });
if (lessonSteps.length !== 4) fail(`lesson seam: expected the four tracks, found ${lessonSteps.length}`);
{
  const from = 'const lesson = { title: tr.title,', to = 'const lesson = { id: tr.id, at: Math.min(s.step, tr.steps.length-1), title: tr.title,';
  if (logic.split(from).length !== 2) fail('lesson seam: the lesson line has moved');
  logic = logic.replace(from, to);
}

// Expert seam (L1112), the same way: what a sample expert says about himself is only on his own page.
const EXPERT = /( role:'[^\n]*? next:'[^\n']*'),\n\s*(bio:[\s\S]*?how:'[^\n]*')\}/g;
const expertWords = [];
logic = logic.replace(EXPERT, (whole, head, words, at) => { const id = logic.slice(0, at).match(/(\w+):\{name:'[^']*', av:[^\n]*?,$/)?.[1]; if (!id) return whole; expertWords.push(`  ${id}: { ${words} }`); return `${head}, words:'${id}'}`; });
if (expertWords.length !== 4) fail(`expert seam: expected the four sample experts, found ${expertWords.length}`);

// Avatar seam (L1112): "Describe your avatar" replaced the builder [LOCKED, A1-34] and always covers it, but its parts still came
// with every first visit. The list of parts and the grid that drew them are left out; the heading, Skip, his colours and Done stay.
{
  const one = (text, re, now, what) => { if ((text.match(new RegExp(re, 'g')) ?? []).length !== 1) fail(`avatar seam: ${what} not found exactly once`); return text.replace(re, now); };
  logic = one(logic, /    const avCatNames = [\s\S]*?\n    const avOptions = [^\n]*\n/, '', 'the list of parts');
  logic = one(logic, / avCats, avOptions,/, '', 'the two names it gave the screen');
  svelte = one(svelte, /\n    <div [^>]*>\n      \{#each v\.avCats as c\}[\s\S]*?(?=\n    <div style="padding:10px 16px 44px)/, '', 'the grid of parts');
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

fs.writeFileSync(
  path.join(OUT, 'logic.js'),
  `// GENERATED by tools/convert-mockup.mjs from docs/MCSA_App_-_Offline.html — do not edit.
// The mock-up's logic script, verbatim, with three seams: (1) asset paths are site-absolute,
// (2) DCLogic is the local shim, (3) the class is exported. Real backend wiring happens in
// src/lib/mockup/wire.js by overriding handlers — never by editing this file.
// @ts-nocheck
import { DCLogic } from '../mockup-runtime/dclogic.js';
${logic}
export { Component, INDEX, ROOMS, PEOPLE, LANG };
`
);

fs.writeFileSync(
  path.join(OUT, 'Phone.svelte'),
  `<!-- GENERATED by tools/convert-mockup.mjs from docs/MCSA_App_-_Offline.html — do not edit.
     The mock-up's own markup, transpiled: layout, inline styles and copy are the design's. -->
<script>
${screenImports}
  /** @type {{ v: any }} */
  let { v } = $props();
</script>

${svelte.trim()}
`
);

fs.writeFileSync(
  path.join(OUT, 'lesson-steps.js'),
  `// GENERATED by tools/convert-mockup.mjs from docs/MCSA_App_-_Offline.html — do not edit.
// The words of each lesson step, for the Lesson screen only (L1112).
/** @type {Record<string, { kicker: string, title: string, body: string, tryIt?: string }[]>} */
export const STEPS = {
${lessonSteps.join(',\n')}
};
`
);
fs.writeFileSync(
  path.join(OUT, 'expert-words.js'),
  `// GENERATED by tools/convert-mockup.mjs from docs/MCSA_App_-_Offline.html — do not edit.
// What the sample experts say about themselves, for the Expert profile screen only (L1112).
/** @type {Record<string, { bio: string, facts: { label: string, value: string }[], how: string }>} */
export const EXPERT_WORDS = {
${expertWords.join(',\n')}
};
`
);

fs.writeFileSync(path.join(OUT, 'copy-defaults.json'), JSON.stringify(copyDefaults, null, 2) + '\n');

fs.writeFileSync(
  path.join(OUT, 'conversion-report.json'),
  JSON.stringify({ source: 'docs/MCSA_App_-_Offline.html', ...counts, markupBytes: markup.length, logicBytes: logic.length }, null, 2) + '\n'
);
console.log(`OK: ${counts.screens} screens, ${counts.if} if-blocks, ${counts.each} each-blocks, ${counts.click} click handlers, ${counts.bindings} bindings -> src/lib/mockup/`);
