import { z } from 'zod';

// K1: the proof form's one schema, used by the server action and by the client's early feedback.
export const schema = z.object({
  handle: z.string().trim().min(3, 'At least 3 letters').max(24, 'At most 24 letters').regex(/^[A-Za-z0-9_]+$/, 'Letters, numbers and _ only'),
  language: z.string().min(1, 'Choose a language'),
  about: z.string().trim().max(280, 'At most 280 letters').default('')
});
