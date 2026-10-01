import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { env } from '../env';
import { log } from '../log';

/**
 * L75 — the one place MCSA calls an AI model (operator/OPERATOR_AI_v1.md). It receives ONE thing: the text
 * of a post a member reported. It returns a SUGGESTION for a human moderator, never a decision.
 * scripts/audit/ai-boundary.mjs keeps every import of this SDK inside src/lib/server/ai/ and keeps this
 * folder away from the crisis path, the clinical store and everything else in CLAUDE.md §2's lock.
 *
 * The request itself (prompt, schema, model, refusal fallback) lives in prompt.js, shared with the accuracy
 * evaluation. Fail-open: any error, refusal, timeout or invalid output returns null and the queue works as before.
 */
import { askModel, MODEL, PROMPT_VERSION, CATEGORIES, Output } from './prompt.js';
export { MODEL, PROMPT_VERSION, CATEGORIES };
export type Suggestion = z.infer<typeof Output>;

export interface ModerationProvider {
  readonly name: 'anthropic' | 'fake';
  readonly model: string;
  suggest(postText: string): Promise<Suggestion | null>;
}

let client: Anthropic | null = null;

const anthropicProvider: ModerationProvider = {
  name: 'anthropic',
  model: MODEL,
  async suggest(postText) {
    const key = env().ANTHROPIC_API_KEY;
    if (!key) return null; // no key configured: unavailable, never an error a man could see
    client ??= new Anthropic({ apiKey: key });
    try {
      // the shared request (prompt.js) — the same bytes the accuracy evaluation sends; a moderator is waiting, so it fails open
      return (await askModel(client, postText)) as Suggestion | null;
    } catch (e) {
      // the error's class only — never the post, the prompt or the response
      log.error('ai_unavailable', { kind: e instanceof Anthropic.APIError ? `api_${e.status ?? 'unknown'}` : (e as Error)?.name ?? 'unknown' });
      return null;
    }
  }
};

/**
 * Deterministic stand-in for tests and CI (no key, no cost, no network). It is NOT a model and says so in
 * every answer; the gate refuses AI_MODE=live with it.
 */
export const fakeProvider: ModerationProvider = {
  name: 'fake',
  model: 'fake-deterministic',
  async suggest(postText) {
    if (/https?:\/\/|www\.|buy now|click here|whatsapp me/i.test(postText)) {
      return { category: 'spam', suggestion: 'remove', draftNote: 'Removed: advertising or links (test provider).', reason: 'TEST PROVIDER, not a model: the post contains a link or a sales phrase.' };
    }
    return { category: 'unclear', suggestion: 'unsure', draftNote: '', reason: 'TEST PROVIDER, not a model: no rule pattern matched.' };
  }
};

export function provider(): ModerationProvider {
  return env().AI_PROVIDER === 'fake' ? fakeProvider : anthropicProvider;
}
