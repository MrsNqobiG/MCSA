// Directory record schema (showcase addendum v2.3, X1). Plain JS so tools/*.mjs and the app share it.
// Mirrors db/migrations/0012_directory.sql. A missing value is null — never guessed.
import { z } from 'zod';

/** @public read by tools/directory-verify.mjs and scripts/audit/extraction-accuracy.mjs through a dynamic import Knip cannot follow */
export const VERDICTS = ['correct', 'corrected', 'dead', 'wrong'];
/** Non-contact fields: the ONLY fields confidence routing may auto-accept. A number is never one of them. */
/** @public read by tools/directory-verify.mjs and scripts/audit/extraction-accuracy.mjs through a dynamic import Knip cannot follow */
export const NON_CONTACT_FIELDS = ['province', 'languages', 'cost', 'hours', 'walkInOrReferral'];

/** @param {import("zod").ZodTypeAny} value */
const field = (value) =>
  z.object({
    value: value.nullable(),
    confidence: z.number().min(0).max(1).nullable(), // rule strength — an ordinal prior, NOT a probability until calibrated (X4)
    rule: z.string().nullable(), // which deterministic rule produced it
    raw: z.string().max(400).nullable() // the source text it was read from, so a disputed value can be re-derived
  });

const contactNumber = z.object({
  value: z.string().regex(/^\+?[0-9 ]{5,20}$/),
  kind: z.enum(['voice', 'whatsapp']),
  confidence: z.number().min(0).max(1),
  rule: z.string(),
  raw: z.string().max(400)
});

export const extractedRecord = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  organisation: z.string().min(1), // from the operator-approved source list, not from the page
  serviceType: z.string().nullable(), // from the source list
  pageTitle: z.string().nullable(),
  province: field(z.array(z.string())),
  languages: field(z.array(z.string())),
  cost: field(z.string()),
  hours: field(z.string()),
  walkInOrReferral: field(z.enum(['walk-in', 'referral'])),
  contactNumbers: z.array(contactNumber),
  sourceUrl: z.string().url(),
  sourceContentHash: z.string().regex(/^[0-9a-f]{64}$/),
  extractedAt: z.string().datetime(),
  extractionMethod: z.literal('deterministic-v1'),
  status: z.literal('extracted')
});

const publishedField = z.object({
  value: z.union([z.string(), z.array(z.string())]).nullable(),
  state: z.enum(['human-verified', 'auto-accepted'])
});
/** @public read by tools/directory-verify.mjs and scripts/audit/extraction-accuracy.mjs through a dynamic import Knip cannot follow */
export const publishedRecord = z.object({
  id: z.string(),
  organisation: z.string(),
  serviceType: z.string().nullable(),
  status: z.enum(['auto-accepted', 'human-verified', 'dead']),
  fields: z.record(z.string(), publishedField),
  // present ONLY when a human dialled it and it was correct / corrected — the rule that sits above routing
  numbers: z.array(z.object({ value: z.string(), kind: z.enum(['voice', 'whatsapp']), dialledOn: z.string(), dialledBy: z.string() })),
  numberState: z.enum(['dialled', 'not-dialled', 'dead']),
  sourceUrl: z.string().url(),
  extractedAt: z.string(),
  verifiedBy: z.string().nullable(),
  verifiedAt: z.string().nullable()
});
