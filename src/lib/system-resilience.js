// System state screens N82, N83, N84 (Gemini batch 20, reviewed 19 Dec 2026): their words and the one rule they share.
// No network call, no storage. Gemini's offline-queue, sync-conflict, step-up and lockout helpers were dropped (the queue
// is the crisis-path offline-queue.js; "edited on two phones" X-11 is roadmap; step-up had no server behind it).
import cfg from '../../config/system-resilience.v0.json';

export const SYSTEM_RESILIENCE = cfg;

/**
 * N82: may the "update ready" prompt show now? Never on a help or crisis screen, never while he is typing.
 * @param {{ onHelpOrCrisisPath?: boolean, isTypingDraft?: boolean }} [ctx]
 * @returns {{ showPrompt: boolean, reason: 'help' | 'typing' | null }}
 */
export function shouldPromptAppUpdate({ onHelpOrCrisisPath = false, isTypingDraft = false } = {}) {
  if (onHelpOrCrisisPath) return { showPrompt: false, reason: 'help' };
  if (isTypingDraft) return { showPrompt: false, reason: 'typing' };
  return { showPrompt: true, reason: null };
}
