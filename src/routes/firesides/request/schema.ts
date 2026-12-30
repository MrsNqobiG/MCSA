import { z } from 'zod';
import { validateFiresideRequest } from '$lib/firesides-challenges.js';

// Batch 05 · N7 Start a Fireside: boundary validation schema enforcing Δ138 life-and-interest names.
export const schema = z
  .object({
    name: z.string().trim().min(3, 'Use 3 to 40 letters and spaces for the name.').max(40, 'At most 40 characters.'),
    purpose: z
      .string()
      .trim()
      .min(10, 'Write at least 10 characters explaining what this Fireside is for.')
      .max(280, 'Keep the purpose under 280 characters.'),
    language: z.string().trim().min(1, 'Choose a main language.'),
    again: z.string().max(40).optional() // L1150: the request staff asked him to change
  })
  .superRefine((val, ctx) => {
    const check = validateFiresideRequest(val);
    if (!check.ok) {
      if (check.reason === 'diagnosis_name') {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: "Use life-and-interest words (like 'New Dads' or 'After the Loss'), never a clinical diagnosis."
        });
      } else if (check.reason === 'name_invalid') {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: 'Use 3 to 40 letters, numbers, spaces, or dashes.'
        });
      } else if (check.reason === 'language_invalid') {
        ctx.addIssue({
          code: 'custom',
          path: ['language'],
          message: 'Choose one of the five MCSA languages.'
        });
      }
    }
  });
