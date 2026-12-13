// K1: the server half of the kit's forms. Validates a posted form with a zod schema through Superforms; the schema is the
// boundary validation CLAUDE.md §4 asks for. No field values are ever logged here.
import { superValidate } from 'sveltekit-superforms';
import { zod as zod4 } from 'sveltekit-superforms/adapters/zod4';
import type { ZodObject } from 'zod';

export async function readForm<S extends ZodObject>(source: Request | null, schema: S) {
  return source ? superValidate(source, zod4(schema)) : superValidate(zod4(schema));
}
