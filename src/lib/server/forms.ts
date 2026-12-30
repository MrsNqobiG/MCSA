// K1: the server half of the kit's forms. Validates a posted form with a zod schema through Superforms; the schema is the
// boundary validation CLAUDE.md §4 asks for. No field values are ever logged here.
import { superValidate } from 'sveltekit-superforms';
import { zod as zod4 } from 'sveltekit-superforms/adapters/zod4';
import type { z, ZodObject } from 'zod';

export async function readForm<S extends ZodObject>(source: Request | Record<string, unknown> | null, schema: S) {
  // words the server already holds (F216): put in the boxes, not judged before he has touched them
  if (source && !(source instanceof Request)) return superValidate(source as Partial<z.infer<S>>, zod4(schema), { errors: false });
  return source ? superValidate(source, zod4(schema)) : superValidate(zod4(schema));
}
