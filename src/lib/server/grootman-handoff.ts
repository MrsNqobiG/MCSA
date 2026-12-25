/** GM-25, GM-26 — a grootman hands over, he does not carry it. This card records nothing about the man; no AI, no word list. */
import { randomUUID } from 'node:crypto';
import cfg from '../../../config/grootman-handoff.v0.json';
import { sendNote } from './contact';
import { openThread, send } from './dm';
import { myMen } from './grootman';

export type HandoffResult = { ok: true } | { ok: false; reason: 'off' | 'not_his' | 'not_sent' };
/** The one pre-filled message, to one of his own men, only while it is signed and switched on. */
export async function sendHandoff(grootmanId: string, mentorshipId: string, ref: string): Promise<HandoffResult> {
  if (!cfg.messageOn) return { ok: false, reason: 'off' };
  const him = (await myMen(grootmanId)).find((m) => m.mentorshipId === mentorshipId);
  if (!him) return { ok: false, reason: 'not_his' };
  const t = await openThread(grootmanId, him.handle);
  return t.ok && (await send(grootmanId, t.threadId, cfg.message, ref)).ok ? { ok: true } : { ok: false, reason: 'not_sent' };
}
/** He asks to talk: a note to the team, always the same words, with no man in it. The founders are the coordinator for now. */
export const askToTalk = (grootmanId: string, ref: string = randomUUID()) => sendNote(grootmanId, { ref, topic: 'other', words: cfg.ask });
