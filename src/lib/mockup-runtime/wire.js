/**
 * wire.js — where the mock-up meets the real backend.
 *
 * The generated logic (src/lib/mockup/logic.js) is the design's demo behaviour, verbatim.
 * Real behaviour is layered on here by wrapping renderVals() and intercepting navigation,
 * one flow at a time, in CLAUDE.md §8 priority order. Anything not yet wired keeps the
 * mock-up's demo behaviour and stays labelled as demo data.
 *
 * Deliberately NOT wired: the help path (A7 → A8). Data-Lifecycle type 6 — the help
 * button "needs no data collection at all" — so tapping through to the numbers creates
 * no ticket, no record, no request.
 *
 * Wired so far:
 *   - screenId on the view-model (tests, deep links)
 *   - showHelpBadge: the seven screens with no help route of their own (L12/L13)
 *   - ONBOARDING (M2, L14): A2b → host handle/passphrase step → account + consent records
 *     → recovery codes → A3; leaving A3 saves the avatar recipe
 *   - GBV addendum (L16, operator answers of 22 Sep):
 *       · the "Better Man Journey" room, added THROUGH the mock-up's own ROOMS list, so
 *         A10/A11/A18 and the composer's room picker show it with no new screen
 *       · its demo threads + an honest empty "pinned resources" slot
 *       · sticker categories restricted for posts from that room
 *       · the composer's routing card: GBV wording → plain GBV copy that does NOT claim
 *         "Nobody was notified" (a human-review item IS created server-side)
 *       · the operator-approved GBV row on the in-app help screen (A8)
 *       · composer "share" also saves the post for real when he is signed in
 *   - CHECK-IN + PRIVACY CENTRE (L17): a mood tap is saved (field-encrypted, consent-gated);
 *     the four S2 switches record a grant/withdrawal each time they move; the design's
 *     handler-less "Download your data", "Delete your data" and "Log out" buttons get real
 *     handlers through the converter's action seams.
 */

/** A2b / S2 switch order → consent purpose (must match src/lib/server/consent-wording.ts). */
export const SWITCH_PURPOSES = ['app_experience', 'crisis_features', 'research', 'messages'];
import { ROOMS, PEOPLE } from '../mockup/logic.js';
import copyDefaults from '../mockup/copy-defaults.json';
import gbv from '../../../config/gbv.v0.json';
import copyOverrides from '../../../config/copy-overrides.v0.json';
import lexicon from '../../../config/lexicon.v1.json';
import { presortWith } from '../lexicon.js';
import { extraCrisisLines } from '../generated/crisis-lines';

/** Screens with no Help tab, no help control and no Back in the design itself. */
export const NEEDS_HELP_BADGE = new Set(['role', 'consent', 'avatar', 'pro3', 'expert', 'health', 'mod']);

const GBV_ROOM = gbv.room.id;

// Add the room through the design's own data — once per process (SSR shares the module).
if (!ROOMS.some((r) => r.id === GBV_ROOM)) {
  ROOMS.push({ id: GBV_ROOM, name: gbv.room.name, desc: gbv.room.desc, avs: [PEOPLE.sipho.av, PEOPLE.zakes.av, PEOPLE.thabo.av] });
}

const DEMO_MSGS = gbv.demoThreads.threads.flatMap((t) => t.messages);

/**
 * @param {any} logic an instance of the mock-up's Component
 * @param {{ signedIn: () => boolean,
 *           requestJoin: (payload: {role: string, acks: boolean[], consents: boolean[]}, resume: () => void) => void,
 *           saveAvatar: (recipe: Record<string, number>) => void,
 *           savePost: (post: {roomId: string, body: string}) => void,
 *           saveConsent: (purpose: string, granted: boolean) => void,
 *           saveCheckin: (moodId: string) => void,
 *           downloadData: () => void, requestDelete: () => void, logOut: () => void }} [host]
 */
export function wire(logic, host) {
  const baseRender = logic.renderVals.bind(logic);
  logic.renderVals = () => {
    const v = baseRender();
    const s = logic.state;
    v.screenId = s.screen;
    v.showHelpBadge = NEEDS_HELP_BADGE.has(s.screen) && !s.overlay;

    // routing card: the mock-up's words by default; GBV wording gets the GBV card
    const hit = presortWith(lexicon, s.text ?? '');
    const gbvHit = hit.categories.some((c) => c.startsWith('gbv_'));
    v.routeBody = gbvHit ? gbv.routingCard.body : copyDefaults.routeBody;
    v.routeNote = gbvHit ? gbv.routingCard.note : (copyOverrides.overrides.routeNote?.value ?? copyDefaults.routeNote);
    if (gbvHit) v.distress = true;

    // A8: operator-approved extra rows, same shape the mock-up gives its own
    if (Array.isArray(v.lines)) {
      const lines = [...v.lines];
      for (const x of extraCrisisLines) {
        if (lines.some((l) => l.href === x.href)) continue;
        lines.splice(x.insertAt, 0, { ...x, what: `${x.what} Not yet checked by phone.`, dash: `${(1 - x.age) * 44} 44` });
      }
      v.lines = lines;
    }

    // Better Man Journey: its own threads (never the Fatherhood fallback) + honest empty slot
    if (s.roomId === GBV_ROOM && v.room) {
      // borrow the look of one of the design's own left-aligned bubbles (colours stay the mock-up's)
      const sample = (v.room.msgs ?? []).find((m) => m.align === 'left') ?? v.room.msgs?.[0] ?? {};
      v.room = {
        ...v.room,
        msgs: DEMO_MSGS.map(([w, text]) => {
          const who = PEOPLE[w] ?? PEOPLE.thabo;
          return { ...sample, name: who.name, av: who.av, mood: who.mood, text };
        })
      };
      v.roomResources = [{ kind: 'Pinned', title: 'Nothing pinned yet', by: 'Waiting for an expert to supply and review resources' }];
    }

    // stickers: a banter sticker must not be able to land on a disclosure
    const forPost = (s.posts ?? []).find((p) => p.id === s.stickerFor);
    if (s.overlay === 'sticker' && forPost?.roomId === GBV_ROOM && Array.isArray(v.stickerTabs)) {
      const allowed = new Set(gbv.room.allowedStickerCategories);
      const tabs = v.stickerTabs.filter((t) => allowed.has(t.label));
      const current = v.stickerTabs[s.stickerTab];
      v.stickerTabs = tabs;
      if (!current || !allowed.has(current.label)) {
        const first = tabs[0];
        v.stickers = v.stickers.map((st, i) => ({ ...st, label: `${first.label} · ${i + 1}` }));
      }
    }

    if (host) {
      // S2 (and A2b once signed in): every movement of a switch is a consent record
      if (Array.isArray(v.consents)) {
        v.consents = v.consents.map((c, i) => ({
          ...c,
          toggle: () => {
            const next = !logic.state.consents[i];
            c.toggle();
            if (host.signedIn()) host.saveConsent(SWITCH_PURPOSES[i], next);
          }
        }));
      }
      // A9: the tap is saved; the overlay closes exactly as designed, saved or not
      if (Array.isArray(v.moods)) {
        v.moods = v.moods.map((m) => ({
          ...m,
          pickAndClose: () => {
            if (host.signedIn()) host.saveCheckin(m.id);
            m.pickAndClose();
          }
        }));
      }
      v.downloadData = host.downloadData;
      v.deleteData = host.requestDelete;
      v.logOut = host.logOut;
    }

    if (host && typeof v.share === 'function') {
      const baseShare = v.share;
      v.share = () => {
        const body = (s.text ?? '').trim();
        const roomId = s.roomPick;
        if (body && roomId && host.signedIn()) host.savePost({ roomId, body });
        return baseShare();
      };
    }
    return v;
  };

  if (host) {
    const baseGo = logic.go;
    logic.go = (screen, extra = {}) => {
      const from = logic.state.screen;
      if (from === 'consent' && screen === 'avatar' && !host.signedIn()) {
        host.requestJoin(
          { role: 'member', acks: [...logic.state.popia], consents: [...logic.state.consents] },
          () => baseGo(screen, extra)
        );
        return;
      }
      if (from === 'avatar' && screen === 'home' && host.signedIn()) host.saveAvatar({ ...logic.state.avSel });
      return baseGo(screen, extra);
    };
  }
  return logic;
}
