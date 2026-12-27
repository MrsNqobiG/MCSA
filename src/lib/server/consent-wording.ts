import { createHash } from 'node:crypto';
import { Component } from '../mockup/logic.js';
import copyOverrides from '../../../config/copy-overrides.v0.json';
import copyDefaults from '../mockup/copy-defaults.json';
import firesides from '../../../config/firesides.v0.json';
import grootman from '../../../config/grootman.v0.json';
import majitaMap from '../../../config/majita-map.v0.json';
import shareDetails from '../../../config/share-details.v0.json';
import sessionNotes from '../../../config/session-notes.v0.json';
import journalShare from '../../../config/journal-share.v0.json';
import toolShare from '../../../config/tool-share.v0.json';
import askExpert from '../../../config/ask-expert.v0.json';

/**
 * The exact words a man agreed to, taken from the mock-up's own screens at runtime
 * (A2 tick-boxes + A2b switches) — never retyped. Each wording gets a content-derived
 * version, so if the design's copy ever changes, new consents record the new version
 * and old records still point at the words that were actually shown.
 */
export const ACK_PURPOSES = ['attest_18_plus', 'notice_read', 'special_info_feelings'] as const;
export const SWITCH_PURPOSES = ['app_experience', 'crisis_features', 'research', 'messages'] as const;
/** L133 (N2): consents given once, in the moment, for one request — never a switch; only the crisis ticket route records it. */
export const ONCE_PURPOSES = ['crisis_request_once'] as const;
/** L407: joining a private Fireside (special personal information; the lawyer confirms). Generic on purpose: the words never
 *  name a Fireside, so the append-only consent history says nothing about which one once he has left. Asked at each join. */
const FIRESIDE_PURPOSES = ['fireside_private'] as const;
/** L433: sharing a goal with a grootman to co-sign (opt-in per goal). Generic wording: it never names the goal. */
const MENTOR_PURPOSES = ['grootman_share'] as const;
/** Ask an expert: his question may be health information. Generic: the words never name the professional or their kind. */
const QUESTION_PURPOSES = ['ask_expert'] as const;
/** The Majita map (operator, 23 Dec: counted only if he opts in). That he checked in may say something about his health. */
const MAP_PURPOSES = ['majita_map'] as const;
/** F155: his real name and area to one professional. Generic: the words never name the professional or hold his. */
const DETAILS_PURPOSES = ['share_details'] as const;
/** F352: notes a professional keeps about a session. Generic: the words never name the professional. */
const NOTES_PURPOSES = ['session_notes'] as const;
/** F361: journal entries he sends a professional who asks. Generic: the words never name the professional. */
const JOURNAL_PURPOSES = ['journal_share', 'tool_share'] as const; // F364: and his tool count
export type Purpose = (typeof ACK_PURPOSES)[number] | (typeof SWITCH_PURPOSES)[number] | (typeof ONCE_PURPOSES)[number] | (typeof FIRESIDE_PURPOSES)[number] | (typeof MENTOR_PURPOSES)[number] | (typeof QUESTION_PURPOSES)[number] | (typeof MAP_PURPOSES)[number] | (typeof DETAILS_PURPOSES)[number] | (typeof NOTES_PURPOSES)[number] | (typeof JOURNAL_PURPOSES)[number];
export const ALL_PURPOSES: readonly Purpose[] = [...ACK_PURPOSES, ...SWITCH_PURPOSES, ...ONCE_PURPOSES, ...FIRESIDE_PURPOSES, ...MENTOR_PURPOSES, ...QUESTION_PURPOSES, ...MAP_PURPOSES, ...DETAILS_PURPOSES, ...NOTES_PURPOSES, ...JOURNAL_PURPOSES];

export interface Wording { purpose: Purpose; wording: string; version: string }

let cache: Map<Purpose, Wording> | null = null;

export function wordings(): Map<Purpose, Wording> {
  if (cache) return cache;
  const v = new Component({ startScreen: 'popia' }).renderVals();
  const out = new Map<Purpose, Wording>();
  const add = (purpose: Purpose, wording: string) =>
    out.set(purpose, { purpose, wording, version: createHash('sha256').update(`${purpose}\n${wording}`).digest('hex').slice(0, 16) });
  if (v.popiaChecks.length !== ACK_PURPOSES.length || v.consents.length !== SWITCH_PURPOSES.length) {
    throw new Error('mock-up consent screens changed shape — re-map purposes before recording consent');
  }
  // L122: 'notice_read' covers the notice's own lead and footer too (the effective words: override, else the design's)
  const notice = ['popiaLead', 'popiaFooter'].map((k) => (copyOverrides.overrides as Record<string, { value: string }>)[k]?.value ?? (copyDefaults as Record<string, string>)[k]).join('\n');
  v.popiaChecks.forEach((c: { label: string }, i: number) => add(ACK_PURPOSES[i], ACK_PURPOSES[i] === 'notice_read' ? `${c.label}\n${notice}` : c.label));
  v.consents.forEach((c: { title: string; sub: string }, i: number) => add(SWITCH_PURPOSES[i], `${c.title} — ${c.sub}`));
  // L133: the question he answered and the button he pressed, exactly as shown (config, COPY-UNREVIEWED)
  const extra = copyOverrides.additions as Record<string, { value: string }>;
  add('crisis_request_once', `${extra.askNowQuestion.value}
${extra.askNowYes.value}`);
  // L407: the private-Fireside consent, from config (⟦LAWYER-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧): the question and the button he pressed
  add('fireside_private', `${firesides.consent.wording}
${firesides.consent.yes}`);
  // L433: the grootman goal-share consent, from config (⟦COPY-UNREVIEWED⟧): the words shown and the button he pressed
  add('grootman_share', `${grootman.consent.wording}
${grootman.consent.yes}`);
  add('ask_expert', `${askExpert.consent.wording}
${askExpert.consent.yes}`);
  add('majita_map', `${majitaMap.consent.wording}
${majitaMap.consent.yes}`);
  add('share_details', `${shareDetails.consent.wording}
${shareDetails.consent.yes}`);
  add('journal_share', `${journalShare.consent.wording}
${journalShare.consent.yes}`);
  add('tool_share', `${toolShare.consent.wording}
${toolShare.consent.yes}`);
  add('session_notes', `${sessionNotes.consent.wording}
${sessionNotes.consent.yes}`);
  cache = out;
  return out;
}
